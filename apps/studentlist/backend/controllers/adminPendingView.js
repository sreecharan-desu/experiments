'use strict';

const Student = require('../models/Student');
const DownloadLog = require('../models/DownloadLog');
const { logger } = require('../utils/logger');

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

function buildQueryString(params, overrides = {}) {
  const merged = { ...params, ...overrides };
  const qs = new URLSearchParams();
  Object.entries(merged).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '?format=pending';
}

async function loadPendingStudents({ q = '', section = '', department = '', sort = 'name' } = {}) {
  const [students, submittedIds] = await Promise.all([
    Student.find({})
      .select('admission_number name section department -_id')
      .lean(),
    DownloadLog.distinct('admission_number', { photo_url: { $gt: '' } }),
  ]);

  const submitted = new Set(
    submittedIds.map((id) => String(id || '').trim().toUpperCase()).filter(Boolean)
  );

  const qLower = String(q || '').trim().toLowerCase();
  const sectionFilter = String(section || '').trim();
  const deptFilter = String(department || '').trim();

  let pending = students.filter((s) => {
    const id = String(s.admission_number || '').trim().toUpperCase();
    if (!id || submitted.has(id)) return false;
    if (sectionFilter && String(s.section || '') !== sectionFilter) return false;
    if (deptFilter && String(s.department || '') !== deptFilter) return false;
    if (qLower) {
      const hay = `${s.admission_number || ''} ${s.name || ''} ${s.section || ''} ${s.department || ''}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  const sortKey = String(sort || 'name').toLowerCase();
  pending.sort((a, b) => {
    if (sortKey === 'id') {
      return String(a.admission_number || '').localeCompare(String(b.admission_number || ''));
    }
    if (sortKey === 'section') {
      const sec = String(a.section || '').localeCompare(String(b.section || ''));
      if (sec !== 0) return sec;
    }
    if (sortKey === 'department' || sortKey === 'dept') {
      const dep = String(a.department || '').localeCompare(String(b.department || ''));
      if (dep !== 0) return dep;
    }
    const nameCmp = String(a.name || '').localeCompare(String(b.name || ''), undefined, {
      sensitivity: 'base',
    });
    if (nameCmp !== 0) return nameCmp;
    return String(a.admission_number || '').localeCompare(String(b.admission_number || ''));
  });

  const sections = [
    ...new Set(students.map((s) => String(s.section || '').trim()).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));
  const departments = [
    ...new Set(students.map((s) => String(s.department || '').trim()).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

  return {
    pending,
    sections,
    departments,
    totalStudents: students.length,
    submittedCount: submitted.size,
    pendingCount: students.length - submitted.size,
  };
}

async function showPendingSubmissions(req, res) {
  try {
    const format = String(req.query.format || 'pending').toLowerCase();
    const q = String(req.query.q || '').trim();
    const section = String(req.query.section || '').trim();
    const department = String(req.query.department || '').trim();
    const sort = String(req.query.sort || 'name').toLowerCase();
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const page = Math.max(Number(req.query.page) || 1, 1);

    const { pending, sections, departments, totalStudents, submittedCount, pendingCount } =
      await loadPendingStudents({ q, section, department, sort });

    if (format === 'pending-excel' || format === 'pending-csv') {
      const header = ['S.No', 'Admission No.', 'Name', 'Section', 'Department'];
      const lines = [header.join(',')];
      pending.forEach((r, i) => {
        lines.push(
          [i + 1, r.admission_number, r.name, r.section || '', r.department || '']
            .map(escapeCsv)
            .join(',')
        );
      });
      const stamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="not-submitted-${stamp}.csv"`
      );
      return res.status(200).send(`\uFEFF${lines.join('\n')}`);
    }

    const total = pending.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const skip = (safePage - 1) * limit;
    const rows = pending.slice(skip, skip + limit);

    const baseParams = {
      format: 'pending',
      q,
      section,
      department,
      sort,
      limit: String(limit),
    };
    const excelHref = buildQueryString(baseParams, {
      format: 'pending-excel',
      page: undefined,
      limit: undefined,
    });
    const submittedHref = '?format=html';
    const clearHref = '?format=pending';
    const prevHref =
      safePage > 1 ? buildQueryString(baseParams, { page: String(safePage - 1) }) : null;
    const nextHref =
      safePage < totalPages
        ? buildQueryString(baseParams, { page: String(safePage + 1) })
        : null;

    const sectionOpts = [
      `<option value="">All sections</option>`,
      ...sections.map(
        (s) =>
          `<option value="${escapeHtml(s)}"${s === section ? ' selected' : ''}>${escapeHtml(s)}</option>`
      ),
    ].join('');

    const deptOpts = [
      `<option value="">All branches</option>`,
      ...departments.map(
        (d) =>
          `<option value="${escapeHtml(d)}"${d === department ? ' selected' : ''}>${escapeHtml(d)}</option>`
      ),
    ].join('');

    const sortOpts = [
      ['name', 'Name A–Z'],
      ['id', 'Admission No.'],
      ['section', 'Section'],
      ['department', 'Branch'],
    ]
      .map(
        ([v, label]) =>
          `<option value="${v}"${sort === v ? ' selected' : ''}>${label}</option>`
      )
      .join('');

    const tableRows = rows
      .map((r, i) => {
        return `<tr>
  <td data-label="#">${skip + i + 1}</td>
  <td data-label="Admission No.">${escapeHtml(r.admission_number)}</td>
  <td data-label="Name">${escapeHtml(r.name)}</td>
  <td data-label="Section">${escapeHtml(r.section) || '—'}</td>
  <td data-label="Branch">${escapeHtml(r.department) || '—'}</td>
</tr>`;
      })
      .join('\n');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Not submitted — RGUKT Ongole</title>
  <style>
    :root {
      --ink: #15241f;
      --muted: #5d6f67;
      --line: #d5dfd9;
      --paper: #eef3f0;
      --panel: #ffffff;
      --accent: #0f5c4c;
      --accent-deep: #0a3f35;
      --warn: #9a3412;
      --warn-bg: #fff7ed;
      --warn-line: #fdba74;
      --font: "IBM Plex Sans", "Segoe UI", sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: var(--ink);
      background:
        radial-gradient(900px 360px at 100% 0%, rgba(154,52,18,.08), transparent 50%),
        var(--paper);
      font-family: var(--font);
    }
    .wrap { width: min(1100px, calc(100% - 24px)); margin: 0 auto; padding: 28px 0 48px; }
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
    .who { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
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
      background: var(--warn-bg);
      border-color: var(--warn-line);
    }
    .stat .label {
      margin: 0 0 4px; font-size: 0.7rem; letter-spacing: 0.05em;
      text-transform: uppercase; color: var(--muted); font-weight: 650;
    }
    .stat.warn .label { color: var(--warn); }
    .stat .value { margin: 0; font-size: 1.55rem; font-weight: 700; }
    .stat.warn .value { color: var(--warn); }
    .panel {
      background: var(--panel); border: 1px solid var(--line);
      padding: 16px; margin-bottom: 14px;
    }
    .filters {
      display: grid;
      grid-template-columns: 1.6fr 1fr 1fr 1fr auto;
      gap: 12px; align-items: end;
    }
    label {
      display: block; font-size: 0.7rem; font-weight: 650;
      letter-spacing: 0.05em; text-transform: uppercase;
      color: var(--muted); margin-bottom: 5px;
    }
    input, select {
      width: 100%; padding: 9px 11px; border: 1px solid var(--line);
      font: inherit; font-size: 0.92rem; background: #fbfdfc; color: var(--ink);
    }
    .actions { display: flex; gap: 8px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 9px 14px; background: var(--accent); color: #f4faf7;
      text-decoration: none; border: 1px solid var(--accent);
      font-size: 0.88rem; font-weight: 650; cursor: pointer; white-space: nowrap;
    }
    .btn:hover { background: var(--accent-deep); border-color: var(--accent-deep); }
    .btn.secondary { background: #fff; color: var(--accent); }
    .btn.ghost { background: transparent; color: var(--muted); border-color: var(--line); }
    .btn.warn {
      background: var(--warn); border-color: var(--warn); color: #fff7ed;
    }
    .toolbar {
      display: flex; flex-wrap: wrap; gap: 10px;
      align-items: center; margin-bottom: 12px;
    }
    .meta { color: var(--muted); font-size: 0.9rem; margin: 0; flex: 1; min-width: 180px; }
    .meta strong { color: var(--ink); }
    .pager { display: flex; gap: 8px; }
    .table-wrap { overflow-x: auto; border: 1px solid var(--line); background: #fff; }
    table { width: 100%; border-collapse: collapse; min-width: 640px; }
    th, td { padding: 10px 12px; text-align: left; font-size: 0.9rem; border-bottom: 1px solid var(--line); }
    th {
      background: #fff4e8; font-weight: 650; color: #7c2d12;
      font-size: 0.72rem; letter-spacing: 0.05em; text-transform: uppercase;
    }
    tr:last-child td { border-bottom: 0; }
    tr:hover td { background: #fffaf3; }
    .empty { padding: 28px 12px; text-align: center; color: var(--muted); }
    .badge {
      display: inline-block; margin-left: 8px; padding: 2px 8px;
      background: var(--warn-bg); color: var(--warn); border: 1px solid var(--warn-line);
      font-size: 0.78rem; font-weight: 700; vertical-align: middle;
    }
    @media (max-width: 900px) {
      .filters { grid-template-columns: 1fr 1fr; }
      .actions { grid-column: 1 / -1; }
      .stats { grid-template-columns: 1fr; }
    }
    @media (max-width: 720px) {
      .wrap { width: calc(100% - 20px); padding: 16px 0 36px; }
      h1 { font-size: 1.25rem; }
      .who { width: 100%; }
      .who .btn { flex: 1; min-height: 42px; }
      .filters { grid-template-columns: 1fr; }
      .actions { display: grid; grid-template-columns: 1fr 1fr; }
      .toolbar { flex-direction: column; align-items: stretch; }
      .pager .btn, .toolbar .btn { min-height: 42px; }
      .table-wrap { border: 0; background: transparent; overflow: visible; }
      table, thead, tbody, th, td, tr { display: block; width: 100%; min-width: 0; }
      thead { display: none; }
      tbody { display: grid; gap: 10px; }
      tr { background: #fff; border: 1px solid var(--warn-line); padding: 4px 0; }
      td {
        display: grid;
        grid-template-columns: minmax(6.5rem, 36%) minmax(0, 1fr);
        gap: 8px; padding: 9px 12px; border-bottom: 1px solid #f3e7d8;
        word-break: break-word;
      }
      td:last-child { border-bottom: 0; }
      td::before {
        content: attr(data-label);
        font-size: 0.68rem; font-weight: 650; letter-spacing: 0.04em;
        text-transform: uppercase; color: var(--muted); padding-top: 0.2em;
      }
      td[data-label="Name"] { background: #fff7ed; font-weight: 650; }
      td[data-label="#"] { display: none; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div>
        <p class="eyebrow">RGUKT Ongole · Hall tickets</p>
        <h1>Not submitted <span class="badge">${pendingCount}</span></h1>
        <p class="sub">Students on the roster with no photo submission yet. Use Excel to follow up by section or branch.</p>
      </div>
      <div class="who">
        <a class="btn ghost" href="${submittedHref}">Submitted</a>
        <a class="btn ghost" href="?format=gallery">Ticket images</a>
        <a class="btn ghost" href="/api/admin/logout">Sign out</a>
      </div>
    </div>

    <div class="stats">
      <div class="stat">
        <p class="label">Roster total</p>
        <p class="value">${totalStudents}</p>
      </div>
      <div class="stat">
        <p class="label">Submitted</p>
        <p class="value">${submittedCount}</p>
      </div>
      <div class="stat warn">
        <p class="label">Not submitted</p>
        <p class="value">${pendingCount}</p>
      </div>
    </div>

    <form class="panel filters" method="get" action="">
      <input type="hidden" name="format" value="pending" />
      <div>
        <label for="q">Search</label>
        <input id="q" name="q" type="search" placeholder="ID, name, section, branch…" value="${escapeHtml(q)}" />
      </div>
      <div>
        <label for="section">Section</label>
        <select id="section" name="section">${sectionOpts}</select>
      </div>
      <div>
        <label for="department">Branch</label>
        <select id="department" name="department">${deptOpts}</select>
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
        Showing <strong>${rows.length}</strong> of <strong>${total}</strong> not submitted
        · Page <strong>${safePage}</strong> / <strong>${totalPages}</strong>
      </p>
      <div class="pager">
        ${prevHref ? `<a class="btn secondary" href="${prevHref}">Prev</a>` : ''}
        ${nextHref ? `<a class="btn secondary" href="${nextHref}">Next</a>` : ''}
      </div>
      <a class="btn warn" href="${excelHref}">Excel (not submitted)</a>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Admission No.</th>
            <th>Name</th>
            <th>Section</th>
            <th>Branch</th>
          </tr>
        </thead>
        <tbody>
          ${
            tableRows ||
            '<tr><td class="empty" colspan="5">Everyone matching these filters has submitted. Nice.</td></tr>'
          }
        </tbody>
      </table>
    </div>
  </div>
</body>
</html>`;

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).type('html').send(html);
  } catch (error) {
    logger.error('Pending submissions error', { message: error.message });
    return res.status(500).json({
      success: false,
      message: 'Failed to load students who have not submitted.',
    });
  }
}

async function getSubmissionCounts() {
  const [totalStudents, submittedIds] = await Promise.all([
    Student.countDocuments({}),
    DownloadLog.distinct('admission_number', { photo_url: { $gt: '' } }),
  ]);
  const submittedCount = submittedIds.length;
  return {
    totalStudents,
    submittedCount,
    pendingCount: Math.max(0, totalStudents - submittedCount),
  };
}

module.exports = { showPendingSubmissions, getSubmissionCounts, loadPendingStudents };
