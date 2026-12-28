'use strict';

const DownloadLog = require('../models/DownloadLog');
const { streamPhotoArchive, publicIdFromDeliveryUrl } = require('../services/cloudinary');
const { logger } = require('../utils/logger');

const CLOUDINARY_ARCHIVE_MAX = 1000;
const TICKET_ZIP_MAX = 250;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsv(value) {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function formatWhen(date) {
  if (!date) return '';
  return new Date(date).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
}

function parseFilters(query) {
  const q = String(query.q || '').trim();
  const section = String(query.section || '').trim();
  const admission_number = String(query.admission_number || '')
    .trim()
    .toUpperCase();
  const from = String(query.from || '').trim();
  const to = String(query.to || '').trim();
  const sort = String(query.sort || 'newest').toLowerCase();

  return { q, section, admission_number, from, to, sort };
}

function buildFilter({ q, section, admission_number, from, to }) {
  // Hall-ticket photo submissions only — hide older registration PDF download logs.
  // `$gt: ''` matches the partial indexes on DownloadLog.
  const and = [{ photo_url: { $gt: '' } }];

  if (section) and.push({ section });
  if (admission_number) and.push({ admission_number });

  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    and.push({
      $or: [
        { admission_number: rx },
        { student_name: rx },
        { section: rx },
        { ip_address: rx },
      ],
    });
  }

  if (from || to) {
    const range = {};
    if (from) {
      const d = new Date(from);
      if (!Number.isNaN(d.getTime())) range.$gte = d;
    }
    if (to) {
      const d = new Date(to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        range.$lte = d;
      }
    }
    if (Object.keys(range).length) and.push({ downloaded_at: range });
  }

  return { $and: and };
}

function sortSpec(sort) {
  switch (sort) {
    case 'oldest':
      return { downloaded_at: 1 };
    case 'name':
      return { student_name: 1, downloaded_at: -1 };
    case 'section':
      return { section: 1, downloaded_at: -1 };
    case 'id':
      return { admission_number: 1, downloaded_at: -1 };
    case 'newest':
    default:
      return { downloaded_at: -1 };
  }
}

async function fetchDownloadRows(filter, { skip = 0, limit = 5000, sort = 'newest' } = {}) {
  return DownloadLog.find(filter)
    .sort(sortSpec(sort))
    .skip(skip)
    .limit(limit)
    .select('admission_number student_name section downloaded_at ip_address photo_url -_id')
    .lean();
}

function toExcelCsv(rows) {
  const header = [
    'S.No',
    'Admission No.',
    'Name',
    'Section',
    'Submitted at',
    'IP',
    'Photo URL',
  ];
  const lines = [header.join(',')];
  rows.forEach((r, i) => {
    lines.push(
      [
        i + 1,
        r.admission_number,
        r.student_name,
        r.section,
        formatWhen(r.downloaded_at),
        r.ip_address,
        r.photo_url || '',
      ]
        .map(escapeCsv)
        .join(',')
    );
  });
  return `\uFEFF${lines.join('\n')}`;
}

function buildQueryString(params, overrides = {}) {
  const merged = { ...params, ...overrides };
  const qs = new URLSearchParams();
  Object.entries(merged).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '?format=html';
}

function hasNarrowFilters(filters) {
  return Boolean(
    filters.q ||
      filters.section ||
      filters.admission_number ||
      filters.from ||
      filters.to
  );
}

/** Newest-first rows → one Cloudinary public_id per admission (from stored URL). */
function uniquePhotoPublicIds(rows) {
  const seen = new Set();
  const publicIds = [];
  for (const row of rows) {
    const id = String(row.admission_number || '').trim().toUpperCase();
    if (!id || seen.has(id)) continue;
    const publicId = publicIdFromDeliveryUrl(row.photo_url);
    if (!publicId) continue;
    seen.add(id);
    publicIds.push(publicId);
  }
  return publicIds;
}

async function listDownloads(req, res) {
  try {
    const format = String(req.query.format || '').toLowerCase();

    if (format === 'gallery' || format === 'images') {
      const { showTicketGallery } = require('./adminTicketView');
      return showTicketGallery(req, res);
    }

    if (
      format === 'pending' ||
      format === 'missing' ||
      format === 'pending-excel' ||
      format === 'pending-csv'
    ) {
      const { showPendingSubmissions } = require('./adminPendingView');
      return showPendingSubmissions(req, res);
    }

    const filters = parseFilters(req.query);
    const filter = buildFilter(filters);

    if (format === 'excel' || format === 'csv' || format === 'xlsx') {
      const rows = await fetchDownloadRows(filter, {
        skip: 0,
        limit: 10000,
        sort: filters.sort,
      });
      const csv = toExcelCsv(rows);
      const stamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="photo-submissions-${stamp}.csv"`
      );
      return res.status(200).send(csv);
    }

    if (format === 'zip' || format === 'photos') {
      const narrow = hasNarrowFilters(filters);
      let publicIds;

      if (narrow) {
        const rows = await fetchDownloadRows(filter, {
          skip: 0,
          limit: 10000,
          sort: 'newest',
        });
        publicIds = uniquePhotoPublicIds(rows);
        if (!publicIds.length) {
          return res.status(404).json({
            success: false,
            message: 'No photo submissions match these filters.',
          });
        }
        if (publicIds.length > CLOUDINARY_ARCHIVE_MAX) {
          return res.status(400).json({
            success: false,
            message: `Too many photos (${publicIds.length}). Filter by section or date, then download again (max ${CLOUDINARY_ARCHIVE_MAX}).`,
          });
        }
      }

      try {
        await streamPhotoArchive(res, {
          publicIds,
          filename: narrow ? 'hall-ticket-photos-filtered' : 'hall-ticket-photos',
        });
        return;
      } catch (error) {
        if (!res.headersSent) {
          return res.status(error.statusCode || 502).json({
            success: false,
            message: error.message || 'Could not build the photo ZIP.',
          });
        }
        return;
      }
    }

    if (format === 'tickets' || format === 'pdfs' || format === 'pdf') {
      const rows = await fetchDownloadRows(filter, {
        skip: 0,
        limit: 10000,
        sort: 'newest',
      });
      try {
        // Lazy-load so archiver/PDF bulk code cannot take down the admin HTML page.
        const { streamSubmissionTickets } = require('../services/bulkHallTickets');
        await streamSubmissionTickets(res, rows);
        return;
      } catch (error) {
        if (!res.headersSent) {
          return res.status(error.statusCode || 502).json({
            success: false,
            message:
              error.message ||
              `Could not build hall ticket PDFs (max ${TICKET_ZIP_MAX} per download).`,
          });
        }
        return;
      }
    }

    if (
      format === 'print' ||
      format === 'merged' ||
      format === 'printpdf' ||
      format === 'tickets-print'
    ) {
      const rows = await fetchDownloadRows(filter, {
        skip: 0,
        limit: 10000,
        sort: 'newest',
      });
      try {
        const { streamMergedHallTickets } = require('../services/bulkHallTickets');
        await streamMergedHallTickets(res, rows);
        return;
      } catch (error) {
        if (!res.headersSent) {
          return res.status(error.statusCode || 502).json({
            success: false,
            message:
              error.message ||
              `Could not build the print PDF (max ${TICKET_ZIP_MAX} tickets).`,
          });
        }
        return;
      }
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 500);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const skip = (page - 1) * limit;

    const hallTicketOnly = { photo_url: { $gt: '' } };

    const { getSubmissionCounts } = require('./adminPendingView');
    const [rows, total, uniqueStudents, sections, counts] = await Promise.all([
      fetchDownloadRows(filter, { skip, limit, sort: filters.sort }),
      DownloadLog.countDocuments(filter),
      DownloadLog.distinct('admission_number', filter),
      DownloadLog.distinct('section', hallTicketOnly),
      getSubmissionCounts(),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const sectionOptions = sections.filter(Boolean).sort((a, b) => a.localeCompare(b));

    const wantsHtml =
      format === 'html' ||
      (req.accepts(['html', 'json']) === 'html' && !format);

    if (wantsHtml) {
      const baseParams = {
        format: 'html',
        q: filters.q,
        section: filters.section,
        admission_number: filters.admission_number,
        from: filters.from,
        to: filters.to,
        sort: filters.sort,
        limit: String(limit),
      };

      const excelHref = buildQueryString(baseParams, { format: 'excel', page: undefined });
      const zipHref = buildQueryString(baseParams, { format: 'zip', page: undefined, limit: undefined });
      const ticketsHref = buildQueryString(baseParams, {
        format: 'tickets',
        page: undefined,
        limit: undefined,
      });
      const printHref = buildQueryString(baseParams, {
        format: 'print',
        page: undefined,
        limit: undefined,
      });
      const clearHref = '?format=html';
      const prevHref =
        page > 1 ? buildQueryString(baseParams, { page: String(page - 1) }) : null;
      const nextHref =
        page < totalPages
          ? buildQueryString(baseParams, { page: String(page + 1) })
          : null;

      const sectionOptsHtml = [
        `<option value="">All sections</option>`,
        ...sectionOptions.map(
          (s) =>
            `<option value="${escapeHtml(s)}"${
              s === filters.section ? ' selected' : ''
            }>${escapeHtml(s)}</option>`
        ),
      ].join('');

      const sortOpts = [
        ['newest', 'Newest first'],
        ['oldest', 'Oldest first'],
        ['name', 'Name A–Z'],
        ['section', 'Section'],
        ['id', 'Admission No.'],
      ]
        .map(
          ([v, label]) =>
            `<option value="${v}"${filters.sort === v || (!filters.sort && v === 'newest') ? ' selected' : ''}>${label}</option>`
        )
        .join('');

      const csrfToken = String(req.admin?.csrf || '');

      const tableRows = rows
        .map((r, i) => {
          const photoHref = /^https:\/\/res\.cloudinary\.com\//.test(r.photo_url || '')
            ? `<a class="pdf-link" href="${escapeHtml(r.photo_url)}" target="_blank" rel="noopener">View photo</a>`
            : '—';
          const unlockCell = csrfToken
            ? `<form class="unlock-form" method="post" action="/api/admin/unlock">
  <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}" />
  <input type="hidden" name="admission_number" value="${escapeHtml(r.admission_number)}" />
  <input type="hidden" name="format" value="html" />
  <button type="submit" class="btn unlock">Unlock</button>
</form>`
            : '—';
          return `<tr>
  <td data-label="#">${skip + i + 1}</td>
  <td data-label="Admission No.">${escapeHtml(r.admission_number)}</td>
  <td data-label="Name">${escapeHtml(r.student_name)}</td>
  <td data-label="Section">${escapeHtml(r.section) || '—'}</td>
  <td data-label="Submitted at">${escapeHtml(formatWhen(r.downloaded_at))}</td>
  <td data-label="IP">${escapeHtml(r.ip_address) || '—'}</td>
  <td data-label="Photo">${photoHref}</td>
  <td data-label="Unlock">${unlockCell}</td>
</tr>`;
        })
        .join('\n');

      const adminEmail = escapeHtml(req.admin?.email || process.env.ADMIN_EMAIL || '');
      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Photo submissions — RGUKT Ongole</title>
  <style>
    :root {
      --ink: #15241f;
      --muted: #5d6f67;
      --line: #d5dfd9;
      --paper: #eef3f0;
      --panel: #ffffff;
      --accent: #0f5c4c;
      --accent-deep: #0a3f35;
      --font: "IBM Plex Sans", "Segoe UI", sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: var(--ink);
      background:
        radial-gradient(900px 360px at 0% 0%, rgba(15,92,76,.10), transparent 50%),
        var(--paper);
      font-family: var(--font);
    }
    .wrap { width: min(1180px, calc(100% - 24px)); margin: 0 auto; padding: 28px 0 48px; }
    .top {
      display: flex; flex-wrap: wrap; gap: 12px 20px;
      align-items: flex-end; justify-content: space-between;
      margin-bottom: 18px;
    }
    .eyebrow {
      margin: 0 0 6px; font-size: 0.72rem; letter-spacing: 0.12em;
      text-transform: uppercase; color: var(--muted); font-weight: 650;
    }
    h1 { font-size: 1.45rem; margin: 0 0 4px; font-weight: 650; }
    .sub { color: var(--muted); font-size: 0.92rem; margin: 0; max-width: 40rem; }
    .who {
      display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
      color: var(--muted); font-size: 0.88rem;
    }
    .who > span { word-break: break-all; }
    .panel {
      background: var(--panel);
      border: 1px solid var(--line);
      padding: 16px;
      margin-bottom: 14px;
    }
    .filters {
      display: grid;
      grid-template-columns: 1.5fr 1fr 1fr 1fr 1fr auto;
      gap: 12px;
      align-items: end;
    }
    label {
      display: block; font-size: 0.7rem; font-weight: 650;
      letter-spacing: 0.05em; text-transform: uppercase;
      color: var(--muted); margin-bottom: 5px;
    }
    input, select {
      width: 100%;
      padding: 9px 11px;
      border: 1px solid var(--line);
      font: inherit;
      font-size: 0.92rem;
      background: #fbfdfc;
      color: var(--ink);
    }
    input:focus, select:focus {
      outline: 2px solid rgba(15,92,76,.22);
      border-color: var(--accent);
      background: #fff;
    }
    .actions { display: flex; gap: 8px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 9px 14px;
      background: var(--accent);
      color: #f4faf7;
      text-decoration: none;
      border: 1px solid var(--accent);
      font-size: 0.88rem;
      font-weight: 650;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn:hover { background: var(--accent-deep); border-color: var(--accent-deep); }
    .btn.secondary { background: #fff; color: var(--accent); }
    .btn.secondary:hover { background: #e8f0ec; }
    .btn.ghost { background: transparent; color: var(--muted); border-color: var(--line); }
    .btn.ghost:hover { color: var(--ink); background: #fff; }
    .toolbar {
      display: flex; flex-wrap: wrap; gap: 10px;
      align-items: center; margin-bottom: 12px;
    }
    .toolbar-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .meta { color: var(--muted); font-size: 0.9rem; margin: 0; flex: 1; min-width: 180px; }
    .meta strong { color: var(--ink); font-weight: 650; }
    .pager { display: flex; gap: 8px; align-items: center; }
    .pager span { font-size: 0.86rem; color: var(--muted); }
    .table-wrap { overflow-x: auto; border: 1px solid var(--line); background: #fff; -webkit-overflow-scrolling: touch; }
    table { width: 100%; border-collapse: collapse; min-width: 760px; }
    th, td { padding: 10px 12px; text-align: left; font-size: 0.9rem; border-bottom: 1px solid var(--line); }
    th {
      background: #f3f7f5; font-weight: 650; color: #31453e;
      font-size: 0.72rem; letter-spacing: 0.05em; text-transform: uppercase;
    }
    tr:last-child td { border-bottom: 0; }
    tr:hover td { background: #f7fbf9; }
    .pdf-link { color: var(--accent); font-weight: 650; text-decoration: none; }
    .pdf-link:hover { text-decoration: underline; }
    .unlock-form { margin: 0; }
    .btn.unlock {
      padding: 6px 10px; font-size: 0.78rem; background: #fff;
      color: var(--accent-deep); border: 1px solid var(--line); cursor: pointer;
    }
    .btn.unlock:hover { border-color: var(--accent); background: #f3faf7; }
    .btn.warn {
      background: #9a3412; border-color: #9a3412; color: #fff7ed;
    }
    .btn.warn:hover { background: #7c2d12; border-color: #7c2d12; }
    .empty { padding: 28px 12px; text-align: center; color: var(--muted); }
    .stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }
    .stat {
      background: var(--panel);
      border: 1px solid var(--line);
      padding: 14px 16px;
    }
    .stat.warn {
      background: #fff7ed;
      border-color: #fdba74;
    }
    .stat .label {
      margin: 0 0 4px; font-size: 0.7rem; letter-spacing: 0.05em;
      text-transform: uppercase; color: var(--muted); font-weight: 650;
    }
    .stat.warn .label { color: #9a3412; }
    .stat .value { margin: 0; font-size: 1.55rem; font-weight: 700; }
    .stat.warn .value { color: #9a3412; }
    .stat a { color: inherit; text-decoration: none; }
    .stat a:hover .value { text-decoration: underline; }
    @media (max-width: 960px) {
      .filters { grid-template-columns: 1fr 1fr; }
      .actions { grid-column: 1 / -1; }
      .stats { grid-template-columns: 1fr; }
    }
    @media (max-width: 720px) {
      .wrap { width: calc(100% - 20px); padding: 16px 0 36px; }
      h1 { font-size: 1.25rem; }
      .sub { font-size: 0.86rem; }
      .top { align-items: stretch; margin-bottom: 14px; }
      .who { width: 100%; }
      .who .btn { flex: 1 1 auto; min-height: 42px; }
      .panel { padding: 12px; }
      .filters { grid-template-columns: 1fr; gap: 10px; }
      .actions { display: grid; grid-template-columns: 1fr 1fr; }
      .actions .btn { width: 100%; min-height: 44px; }
      .toolbar { flex-direction: column; align-items: stretch; gap: 10px; }
      .meta { min-width: 0; font-size: 0.84rem; line-height: 1.45; }
      .toolbar-actions { width: 100%; }
      .toolbar-actions .btn { flex: 1 1 calc(50% - 8px); min-height: 42px; font-size: 0.82rem; }
      .pager { width: 100%; }
      .pager .btn { flex: 1; min-height: 42px; }
      .table-wrap { border: 0; background: transparent; overflow: visible; }
      table, thead, tbody, th, td, tr { display: block; width: 100%; min-width: 0; }
      thead { display: none; }
      tbody { display: grid; gap: 10px; }
      tr {
        background: #fff; border: 1px solid var(--line);
        padding: 4px 0;
      }
      tr:hover td { background: transparent; }
      td {
        display: grid;
        grid-template-columns: minmax(6.5rem, 36%) minmax(0, 1fr);
        gap: 8px;
        padding: 9px 12px;
        border-bottom: 1px solid #edf2ef;
        font-size: 0.88rem;
        word-break: break-word;
      }
      td:last-child { border-bottom: 0; }
      td::before {
        content: attr(data-label);
        font-size: 0.68rem;
        font-weight: 650;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted);
        padding-top: 0.2em;
      }
      td[data-label="Name"] {
        background: #f6faf8;
        font-weight: 650;
      }
      td[data-label="#"] { display: none; }
      .btn.unlock { width: 100%; min-height: 40px; }
      td .empty { display: block; padding: 24px 8px; }
      tr:has(td.empty) { border-style: dashed; }
      tr:has(td.empty) td {
        display: block;
        grid-template-columns: none;
      }
      tr:has(td.empty) td::before { content: none; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div>
        <p class="eyebrow">RGUKT Ongole · Hall tickets</p>
        <h1>Photo submissions</h1>
        <p class="sub">One row per student. Unlock a row if the student needs to replace their photo.</p>
      </div>
      <div class="who">
        <span>${adminEmail}</span>
        <a class="btn warn" href="?format=pending">Not submitted (${counts.pendingCount})</a>
        <a class="btn ghost" href="?format=gallery">Ticket images</a>
        <a class="btn ghost" href="/api/admin/logout">Sign out</a>
      </div>
    </div>

    <div class="stats">
      <div class="stat">
        <p class="label">Roster total</p>
        <p class="value">${counts.totalStudents}</p>
      </div>
      <div class="stat">
        <p class="label">Submitted</p>
        <p class="value">${counts.submittedCount}</p>
      </div>
      <div class="stat warn">
        <a href="?format=pending">
          <p class="label">Not submitted — open list</p>
          <p class="value">${counts.pendingCount}</p>
        </a>
      </div>
    </div>

    <form class="panel filters" method="get" action="">
      <input type="hidden" name="format" value="html" />
      <div>
        <label for="q">Search</label>
        <input id="q" name="q" type="search" placeholder="ID, name, section, IP…" value="${escapeHtml(filters.q)}" />
      </div>
      <div>
        <label for="section">Section</label>
        <select id="section" name="section">${sectionOptsHtml}</select>
      </div>
      <div>
        <label for="from">From</label>
        <input id="from" name="from" type="date" value="${escapeHtml(filters.from)}" />
      </div>
      <div>
        <label for="to">To</label>
        <input id="to" name="to" type="date" value="${escapeHtml(filters.to)}" />
      </div>
      <div>
        <label for="sort">Sort</label>
        <select id="sort" name="sort">${sortOpts}</select>
      </div>
      <div class="actions">
        <button class="btn" type="submit">Apply</button>
        <a class="btn secondary" href="${clearHref}">Clear</a>
      </div>
    </form>

    <div class="toolbar">
      <p class="meta">
        Showing <strong>${rows.length}</strong> of <strong>${total}</strong>
        · Students <strong>${uniqueStudents.length}</strong>
        · Page <strong>${page}</strong> / <strong>${totalPages}</strong>
      </p>
      <div class="pager">
        ${prevHref ? `<a class="btn secondary" href="${prevHref}">Prev</a>` : ''}
        ${nextHref ? `<a class="btn secondary" href="${nextHref}">Next</a>` : ''}
      </div>
      <div class="toolbar-actions">
        <a class="btn warn" href="?format=pending">Not submitted</a>
        <a class="btn secondary" href="?format=gallery">Ticket images</a>
        <a class="btn" href="${excelHref}">Excel</a>
        <a class="btn" href="${zipHref}">Photos ZIP</a>
        <a class="btn" href="${ticketsHref}">Tickets ZIP (A–Z)</a>
        <a class="btn" href="${printHref}">Print PDF (all)</a>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Admission No.</th>
            <th>Name</th>
            <th>Section</th>
            <th>Submitted at</th>
            <th>IP</th>
            <th>Photo</th>
            <th>Unlock</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows || '<tr><td class="empty" colspan="8">No submissions match these filters.</td></tr>'}
        </tbody>
      </table>
    </div>
  </div>
</body>
</html>`;

      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).type('html').send(html);
    }

    return res.status(200).json({
      success: true,
      meta: {
        total,
        unique_students: uniqueStudents.length,
        page,
        limit,
        pages: Math.max(1, Math.ceil(total / limit)),
        filters,
      },
      data: rows.map((r) => ({
        admission_number: r.admission_number,
        student_name: r.student_name,
        section: r.section,
        submitted_at: r.downloaded_at,
        ip_address: r.ip_address,
        photo_url: r.photo_url || '',
      })),
    });
  } catch (error) {
    logger.error('listDownloads error', { message: error.message });
    return res.status(500).json({
      success: false,
      message: 'Failed to load download log.',
    });
  }
}

async function unlockSubmission(req, res) {
  try {
    const studentService = require('../services/studentService');
    const id = String(req.body?.admission_number || req.body?.admissionNumber || '')
      .trim()
      .toUpperCase();
    if (!id) {
      return res.status(400).json({ success: false, message: 'Admission number required.' });
    }
    const removed = await studentService.unlockPhotoSubmission(id);
    const wantsHtml =
      String(req.body?.format || req.query.format || '') === 'html' ||
      req.accepts(['html', 'json']) === 'html';
    if (wantsHtml) {
      return res.redirect(302, `/api/admin/downloads?format=html&q=${encodeURIComponent(id)}`);
    }
    return res.status(200).json({
      success: true,
      message:
        removed > 0
          ? `Unlocked ${id}. The student may submit again.`
          : `No locked photo found for ${id}.`,
      removed,
    });
  } catch (error) {
    logger.error('unlockSubmission error', { message: error.message });
    return res.status(500).json({ success: false, message: 'Could not unlock submission.' });
  }
}

module.exports = { listDownloads, unlockSubmission };
