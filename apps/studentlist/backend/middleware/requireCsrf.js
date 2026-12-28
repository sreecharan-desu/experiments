'use strict';

function readCsrf(req) {
  const fromBody = req.body?._csrf || req.body?.csrf;
  const fromHeader = req.headers['x-csrf-token'];
  return String(fromBody || fromHeader || '').trim();
}

/**
 * Require the CSRF value embedded in the admin session cookie.
 * Mount after requireAdminAuth on state-changing admin routes.
 */
function requireCsrf(req, res, next) {
  const expected = String(req.admin?.csrf || '').trim();
  const provided = readCsrf(req);

  if (!expected || !provided || expected !== provided) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or missing CSRF token. Reload the admin page and try again.',
    });
  }

  return next();
}

module.exports = { requireCsrf, readCsrf };
