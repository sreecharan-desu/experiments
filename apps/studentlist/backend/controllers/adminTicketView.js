'use strict';

const DownloadLog = require('../models/DownloadLog');
const { logger } = require('../utils/logger');
const { streamSingleHallTicket } = require('../services/bulkHallTickets');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildQueryString(params, overrides = {}) {
  const merged = { ...params, ...overrides };
  const qs = new URLSearchParams();
  Object.entries(merged).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '?format=gallery';
}

async function streamAdminTicket(req, res) {
  try {
    const id = String(req.params.admissionNumber || '')
      .trim()
      .toUpperCase();
    await streamSingleHallTicket(res, id);
  } catch (error) {
    logger.error('Admin ticket PDF error', {
      message: error.message,
      code: error.code,
    });
    if (!res.headersSent) {
      return res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || 'Could not build hall ticket.',
      });
    }
  }
}

/**
 * Image gallery of hall tickets (PDF pages rendered in-browser via pdf.js).
 */
async function showTicketGallery(req, res) {
  try {
    const q = String(req.query.q || '').trim();
    const section = String(req.query.section || '').trim();
    const sort = String(req.query.sort || 'name').toLowerCase();
    const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 60);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const skip = (page - 1) * limit;

    const and = [{ photo_url: { $gt: '' } }];
    if (section) and.push({ section });
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      and.push({
        $or: [{ admission_number: rx }, { student_name: rx }, { section: rx }],
      });
    }
    const filter = { $and: and };

    // Prefer latest photo per admission, then sort/paginate unique students.
    let sortAfter = { student_name: 1, admission_number: 1 };
    if (sort === 'newest') sortAfter = { downloaded_at: -1 };
    if (sort === 'oldest') sortAfter = { downloaded_at: 1 };
    if (sort === 'id') sortAfter = { admission_number: 1 };
    if (sort === 'section') sortAfter = { section: 1, student_name: 1 };

    const [agg, sections] = await Promise.all([
      DownloadLog.aggregate([
        { $match: filter },
        { $sort: { downloaded_at: -1 } },
        {
          $group: {
            _id: '$admission_number',
            admission_number: { $first: '$admission_number' },
            student_name: { $first: '$student_name' },
            section: { $first: '$section' },
            downloaded_at: { $first: '$downloaded_at' },
            photo_url: { $first: '$photo_url' },
          },
        },
        { $sort: sortAfter },
        {
          $facet: {
            total: [{ $count: 'n' }],
            cards: [{ $skip: skip }, { $limit: limit }],
          },
        },
      ]),
      DownloadLog.distinct('section', { photo_url: { $gt: '' } }),
    ]);

    const facet = agg[0] || { total: [], cards: [] };
    const total = facet.total[0]?.n || 0;
    const cards = facet.cards || [];

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const baseParams = {
      format: 'gallery',
      q,
      section,
      sort,
      limit: String(limit),
    };

    const listHref = buildQueryString({ ...baseParams, format: 'html' }, { limit: '50' });
    const prevHref =
      page > 1 ? buildQueryString(baseParams, { page: String(page - 1) }) : null;
    const nextHref =
      page < totalPages ? buildQueryString(baseParams, { page: String(page + 1) }) : null;

    const sectionOpts = [
      `<option value="">All sections</option>`,
      ...sections
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b))
        .map(
          (s) =>
            `<option value="${escapeHtml(s)}"${s === section ? ' selected' : ''}>${escapeHtml(s)}</option>`
        ),
    ].join('');

    const sortOpts = [
      ['name', 'Name A–Z'],
      ['newest', 'Newest first'],
      ['oldest', 'Oldest first'],
      ['section', 'Section'],
      ['id', 'Admission No.'],
    ]
      .map(
        ([v, label]) =>
          `<option value="${v}"${sort === v ? ' selected' : ''}>${label}</option>`
      )
      .join('');

    const cardsHtml = cards
      .map((r) => {
        const id = escapeHtml(r.admission_number);
        const name = escapeHtml(r.student_name || '');
        const sec = escapeHtml(r.section || '');
        const pdfUrl = `/api/admin/ticket/${encodeURIComponent(r.admission_number)}`;
        return `<article class="card" data-pdf="${escapeHtml(pdfUrl)}" data-id="${id}">
  <div class="frame">
    <canvas class="ticket-canvas" width="420" height="594" aria-label="Hall ticket for ${id}"></canvas>
    <div class="skel" aria-hidden="true">
      <span class="skel-bar skel-bar-lg"></span>
      <span class="skel-bar"></span>
      <span class="skel-photo"></span>
      <span class="skel-bar"></span>
      <span class="skel-bar skel-bar-sm"></span>
      <span class="skel-cut"></span>
      <span class="skel-bar skel-bar-lg"></span>
      <span class="skel-bar"></span>
      <span class="skel-photo"></span>
    </div>
    <div class="err" hidden>
      <p>Could not render</p>
      <button type="button" class="retry">Retry</button>
    </div>
  </div>
  <div class="card-meta">
    <strong>${name || id}</strong>
    <span>${id}${sec ? ` · ${sec}` : ''}</span>
    <a class="open" href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener">Open PDF</a>
  </div>
</article>`;
      })
      .join('\n');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Hall ticket images — RGUKT Ongole</title>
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
        radial-gradient(900px 380px at 8% -8%, rgba(15,92,76,.1), transparent 55%),
        var(--paper);
      font-family: var(--font);
    }
    .wrap { max-width: 1180px; margin: 0 auto; padding: 22px 18px 48px; }
    .top {
      display: flex; flex-wrap: wrap; gap: 12px 18px;
      align-items: flex-end; justify-content: space-between;
      margin-bottom: 16px;
    }
    .top-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .eyebrow {
      margin: 0 0 6px; font-size: 0.72rem; letter-spacing: 0.12em;
      text-transform: uppercase; color: var(--muted); font-weight: 650;
    }
    h1 { margin: 0 0 4px; font-size: 1.45rem; font-weight: 650; }
    .sub { margin: 0; color: var(--muted); font-size: 0.92rem; max-width: 36rem; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 9px 12px; border: 0;
      background: var(--accent); color: #f4faf7; text-decoration: none;
      font: inherit; font-weight: 650; cursor: pointer;
    }
    .btn:hover { background: var(--accent-deep); }
    .btn.secondary, .btn.ghost {
      background: #fff; color: var(--accent-deep); border: 1px solid var(--line);
    }
    .panel {
      background: var(--panel); border: 1px solid var(--line);
      padding: 14px; margin-bottom: 16px;
    }
    .filters {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr auto;
      gap: 10px; align-items: end;
    }
    label {
      display: block; margin: 0 0 5px; font-size: 0.72rem;
      letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); font-weight: 650;
    }
    input, select {
      width: 100%; padding: 9px 10px; border: 1px solid var(--line);
      background: #fbfdfc; font: inherit; color: var(--ink);
    }
    .toolbar {
      display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
      justify-content: space-between; margin-bottom: 14px;
    }
    .count { margin: 0; color: var(--muted); font-size: 0.9rem; }
    .pager { display: flex; gap: 8px; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 14px;
    }
    .card {
      background: var(--panel); border: 1px solid var(--line);
      overflow: hidden;
    }
    .frame {
      position: relative; background: #e4ebe7;
      aspect-ratio: 210 / 297; overflow: hidden;
    }
    .ticket-canvas {
      width: 100%; height: 100%; display: block; object-fit: contain;
      background: #fff; opacity: 0; transition: opacity .25s ease;
    }
    .card.is-ready .ticket-canvas { opacity: 1; }
    .card.is-ready .skel { opacity: 0; pointer-events: none; }
    .skel {
      position: absolute; inset: 0; padding: 10% 12%;
      display: flex; flex-direction: column; gap: 7%;
      transition: opacity .2s ease;
    }
    .skel::before {
      content: "";
      position: absolute; inset: 0;
      background: linear-gradient(
        105deg,
        transparent 35%,
        rgba(255,255,255,.55) 50%,
        transparent 65%
      );
      background-size: 200% 100%;
      animation: shimmer 1.35s ease-in-out infinite;
    }
    @keyframes shimmer {
      0% { background-position: 100% 0; }
      100% { background-position: -100% 0; }
    }
    .skel-bar, .skel-photo, .skel-cut {
      position: relative; z-index: 1;
      background: #cfd9d3; border-radius: 2px;
    }
    .skel-bar { height: 7%; width: 88%; }
    .skel-bar-lg { width: 70%; height: 9%; }
    .skel-bar-sm { width: 55%; height: 6%; }
    .skel-photo {
      width: 28%; aspect-ratio: 3 / 4; align-self: flex-end;
      margin-top: -4%;
    }
    .skel-cut {
      height: 0; border-top: 1px dashed #b7c4bd;
      width: 100%; margin: 2% 0;
      background: transparent;
    }
    .err {
      position: absolute; inset: 0; margin: 0;
      display: grid; place-content: center; gap: 10px; justify-items: center;
      color: #7a2e2e; font-size: 0.88rem;
      background: rgba(248,240,240,.92);
    }
    .err[hidden] { display: none; }
    .err p { margin: 0; }
    .retry {
      border: 1px solid #c9a0a0; background: #fff; color: #7a2e2e;
      font: inherit; font-weight: 650; padding: 7px 12px; cursor: pointer;
    }
    .retry:hover { border-color: #9b2c2c; }
    .card-meta {
      padding: 10px 12px; display: grid; gap: 2px;
      font-size: 0.86rem; color: var(--ink);
    }
    .card-meta strong { font-size: 0.95rem; }
    .card-meta span { color: var(--muted); }
    .open {
      margin-top: 6px; color: var(--accent); font-weight: 650; text-decoration: none;
    }
    .open:hover { text-decoration: underline; }
    .empty {
      grid-column: 1 / -1; padding: 36px; text-align: center; color: var(--muted);
      border: 1px dashed var(--line); background: #fff;
    }
    @media (max-width: 820px) {
      .filters { grid-template-columns: 1fr 1fr; }
      .filters .btn { grid-column: 1 / -1; min-height: 44px; }
      .grid { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
    }
    @media (max-width: 560px) {
      .wrap { padding: 14px 12px 36px; }
      h1 { font-size: 1.25rem; }
      .sub { font-size: 0.86rem; }
      .top { align-items: stretch; gap: 10px; }
      .top-actions { width: 100%; }
      .top-actions .btn { flex: 1; min-height: 42px; }
      .filters { grid-template-columns: 1fr; }
      .toolbar { flex-direction: column; align-items: stretch; gap: 10px; }
      .pager { width: 100%; }
      .pager .btn { flex: 1; min-height: 42px; }
      .grid { grid-template-columns: 1fr; gap: 12px; }
      .card-meta { padding: 12px; }
      .card-meta strong { font-size: 1rem; word-break: break-word; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div>
        <p class="eyebrow">RGUKT Ongole · Hall tickets</p>
        <h1>Ticket images</h1>
        <p class="sub">Rendered hall tickets (Original + Duplicate) for submitted photos.</p>
      </div>
      <div class="top-actions">
        <a class="btn ghost" href="${listHref}">Table view</a>
        <a class="btn ghost" href="?format=pending">Not submitted</a>
        <a class="btn secondary" href="/api/admin/logout">Sign out</a>
      </div>
    </div>

    <form class="panel filters" method="get" action="">
      <input type="hidden" name="format" value="gallery" />
      <div>
        <label for="q">Search</label>
        <input id="q" name="q" type="search" value="${escapeHtml(q)}" placeholder="ID, name, section…" />
      </div>
      <div>
        <label for="section">Section</label>
        <select id="section" name="section">${sectionOpts}</select>
      </div>
      <div>
        <label for="sort">Sort</label>
        <select id="sort" name="sort">${sortOpts}</select>
      </div>
      <div>
        <button class="btn" type="submit">Apply</button>
      </div>
    </form>

    <div class="toolbar">
      <p class="count">Page <strong>${page}</strong> / <strong>${totalPages}</strong> · ${cards.length} shown · ${total} students</p>
      <div class="pager">
        ${prevHref ? `<a class="btn secondary" href="${prevHref}">Prev</a>` : ''}
        ${nextHref ? `<a class="btn secondary" href="${nextHref}">Next</a>` : ''}
      </div>
    </div>

    <div class="grid" id="gallery">
      ${cardsHtml || '<p class="empty">No photo submissions match these filters.</p>'}
    </div>
  </div>

  <script type="module">
    import * as pdfjs from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
    pdfjs.GlobalWorkerOptions.workerSrc =
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';

    const queue = [];
    let active = 0;
    const MAX = 2;

    function pump() {
      while (active < MAX && queue.length) {
        const job = queue.shift();
        active += 1;
        job().finally(() => {
          active -= 1;
          pump();
        });
      }
    }

    function enqueue(fn) {
      queue.push(fn);
      pump();
    }

    async function loadPdfBytes(url) {
      const res = await fetch(url, {
        credentials: 'same-origin',
        headers: { Accept: 'application/pdf' },
      });
      if (!res.ok) {
        throw new Error('PDF HTTP ' + res.status);
      }
      const type = String(res.headers.get('content-type') || '');
      if (type && !type.includes('pdf') && !type.includes('octet-stream')) {
        throw new Error('Unexpected type ' + type);
      }
      return new Uint8Array(await res.arrayBuffer());
    }

    async function renderCard(card) {
      const canvas = card.querySelector('.ticket-canvas');
      const err = card.querySelector('.err');
      const url = card.dataset.pdf;
      card.classList.remove('is-ready', 'is-error');
      err.hidden = true;
      try {
        const data = await loadPdfBytes(url);
        // Fetch with cookies in the page, then hand bytes to pdf.js (worker URL fetch drops auth).
        const pdf = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
        const page = await pdf.getPage(1);
        const unscaled = page.getViewport({ scale: 1 });
        const cssWidth = canvas.clientWidth || 420;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: (cssWidth / unscaled.width) * dpr });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d', { alpha: false });
        await page.render({ canvasContext: ctx, viewport }).promise;
        card.classList.add('is-ready');
      } catch (e) {
        console.warn('Ticket preview failed', card.dataset.id, e);
        card.classList.add('is-error');
        err.hidden = false;
      }
    }

    function schedule(card) {
      if (card.dataset.queued) return;
      card.dataset.queued = '1';
      enqueue(async () => {
        await renderCard(card);
        delete card.dataset.queued;
      });
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const card = entry.target;
          io.unobserve(card);
          schedule(card);
        });
      },
      { rootMargin: '160px' }
    );

    document.querySelectorAll('.card[data-pdf]').forEach((card) => {
      io.observe(card);
      card.querySelector('.retry')?.addEventListener('click', () => {
        card.classList.remove('is-error', 'is-ready');
        card.querySelector('.err').hidden = true;
        schedule(card);
      });
    });
  </script>
</body>
</html>`;

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).type('html').send(html);
  } catch (error) {
    logger.error('Ticket gallery error', { message: error.message });
    return res.status(500).json({
      success: false,
      message: 'Failed to load ticket gallery.',
    });
  }
}

module.exports = { streamAdminTicket, showTicketGallery };
