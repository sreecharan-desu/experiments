'use strict';

const { getSession } = require('../utils/adminSession');

function wantsHtml(req) {
  const format = String(req.query.format || '').toLowerCase();
  if (
    format === 'html' ||
    format === 'gallery' ||
    format === 'images' ||
    format === 'pending' ||
    format === 'missing'
  ) {
    return true;
  }
  if (format && format !== 'html') return false;
  return req.accepts(['html', 'json']) === 'html';
}

function requireAdminAuth(req, res, next) {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const hash = String(process.env.ADMIN_PASSWORD_HASH || '').trim();
  const secret = String(process.env.ADMIN_SESSION_SECRET || '').trim();

  if (!email || !hash || !secret) {
    return res.status(503).json({
      success: false,
      message: 'Admin authentication is not configured.',
    });
  }

  const session = getSession(req);
  if (session?.email && session.email === email) {
    req.admin = session;
    return next();
  }

  if (wantsHtml(req)) {
    const nextUrl = encodeURIComponent(req.originalUrl || '/api/admin/downloads?format=html');
    return res.redirect(302, `/api/admin/login?next=${nextUrl}`);
  }

  return res.status(401).json({
    success: false,
    message: 'Admin login required.',
  });
}

module.exports = { requireAdminAuth, wantsHtml };
