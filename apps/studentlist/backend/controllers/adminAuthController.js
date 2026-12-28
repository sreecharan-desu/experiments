'use strict';

const { verifyPassword } = require('../utils/password');
const {
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  getSession,
} = require('../utils/adminSession');
const { logger } = require('../utils/logger');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLoginPage({ error = '', nextPath = '/api/admin/downloads?format=html', email = '' } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Admin login — RGUKT Ongole</title>
  <style>
    :root {
      --ink: #15241f;
      --muted: #5d6f67;
      --line: #d7e0db;
      --paper: #eef3f0;
      --panel: #ffffff;
      --accent: #0f5c4c;
      --accent-deep: #0a3f35;
      --bad: #9b2c2c;
      --font: "IBM Plex Sans", "Segoe UI", sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100svh;
      display: grid;
      place-items: center;
      padding: 24px;
      color: var(--ink);
      background:
        radial-gradient(1000px 420px at 10% -10%, rgba(15,92,76,.12), transparent 55%),
        var(--paper);
      font-family: var(--font);
    }
    .card {
      width: min(420px, 100%);
      background: var(--panel);
      border: 1px solid var(--line);
      padding: 28px 26px 24px;
      box-shadow: 0 18px 40px rgba(20, 40, 34, 0.06);
    }
    .eyebrow {
      margin: 0 0 8px;
      font-size: 0.72rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted);
      font-weight: 600;
    }
    h1 { margin: 0 0 6px; font-size: 1.35rem; font-weight: 650; }
    .sub { margin: 0 0 22px; color: var(--muted); font-size: 0.92rem; line-height: 1.45; }
    label {
      display: block;
      margin: 0 0 6px;
      font-size: 0.75rem;
      font-weight: 650;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .field { margin-bottom: 14px; }
    input {
      width: 100%;
      padding: 11px 12px;
      border: 1px solid var(--line);
      background: #fbfdfc;
      font: inherit;
      color: var(--ink);
    }
    input:focus {
      outline: 2px solid rgba(15,92,76,.22);
      border-color: var(--accent);
      background: #fff;
    }
    .btn {
      width: 100%;
      margin-top: 8px;
      padding: 12px 14px;
      border: 0;
      background: var(--accent);
      color: #f4faf7;
      font: inherit;
      font-weight: 650;
      cursor: pointer;
    }
    .btn:hover { background: var(--accent-deep); }
    .error {
      margin: 0 0 14px;
      padding: 10px 12px;
      background: #fdecec;
      color: var(--bad);
      border: 1px solid #f2c6c6;
      font-size: 0.9rem;
    }
  </style>
</head>
<body>
  <form class="card" method="post" action="/api/admin/login">
    <p class="eyebrow">RGUKT Ongole</p>
    <h1>Admin sign in</h1>
    <p class="sub">Hall-ticket photo submissions console.</p>
    ${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
    <input type="hidden" name="next" value="${escapeHtml(nextPath)}" />
    <div class="field">
      <label for="email">Email</label>
      <input id="email" name="email" type="email" autocomplete="username" required
        value="${escapeHtml(email || process.env.ADMIN_EMAIL || '')}" />
    </div>
    <div class="field">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required />
    </div>
    <button class="btn" type="submit">Sign in</button>
  </form>
</body>
</html>`;
}

function safeNext(nextRaw) {
  const next = String(nextRaw || '/api/admin/downloads?format=html');
  if (!next.startsWith('/api/admin/')) return '/api/admin/downloads?format=html';
  if (next.startsWith('/api/admin/login')) return '/api/admin/downloads?format=html';
  return next;
}

function showLogin(req, res) {
  const session = getSession(req);
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (session?.email && session.email === email) {
    return res.redirect(302, safeNext(req.query.next));
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).type('html').send(
    renderLoginPage({
      nextPath: safeNext(req.query.next),
      email,
    })
  );
}

function login(req, res) {
  try {
    const emailExpected = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const hash = String(process.env.ADMIN_PASSWORD_HASH || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const nextPath = safeNext(req.body?.next);

    if (!emailExpected || !hash) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(503).type('html').send(
        renderLoginPage({ error: 'Admin authentication is not configured.', nextPath, email })
      );
    }

    const okEmail = email === emailExpected;
    const okPass = verifyPassword(password, hash);
    if (!okEmail || !okPass) {
      logger.warn('Admin login failed', { email });
      res.setHeader('Cache-Control', 'no-store');
      return res.status(401).type('html').send(
        renderLoginPage({ error: 'Invalid email or password.', nextPath, email })
      );
    }

    const { token } = createSessionToken(emailExpected);
    setSessionCookie(res, token);
    return res.redirect(302, nextPath);
  } catch (error) {
    logger.error('Admin login error', { message: error.message });
    return res.status(500).type('html').send(
      renderLoginPage({ error: 'Could not sign in. Try again.', nextPath: '/api/admin/downloads?format=html' })
    );
  }
}

function logout(_req, res) {
  clearSessionCookie(res);
  return res.redirect(302, '/api/admin/login');
}

module.exports = { showLogin, login, logout, renderLoginPage };
