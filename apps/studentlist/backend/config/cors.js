'use strict';

const cors = require('cors');

function normalizeOrigin(value) {
  const v = String(value || '').trim();
  if (!v) return null;
  if (v === '*') return '*';
  try {
    if (/^https?:\/\//i.test(v)) return new URL(v).origin;
    return new URL(`https://${v}`).origin;
  } catch {
    return null;
  }
}

function bareHost(hostOrOrigin) {
  const raw = String(hostOrOrigin || '').trim().toLowerCase();
  if (!raw) return '';
  try {
    if (/^https?:\/\//i.test(raw)) return new URL(raw).hostname.replace(/^www\./, '');
  } catch {
    // fall through
  }
  return raw.split(':')[0].replace(/^www\./, '');
}

function requestHost(req) {
  const forwarded = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim();
  const host = forwarded || String(req.headers.host || '').trim();
  return bareHost(host);
}

/**
 * CORS middleware with allowlist.
 * Admin routes are same-site form/cookie traffic — never block them on Origin.
 * Accepts full origins or bare hosts (hallticket-records.rguktong.in → https://…).
 */
function createCorsMiddleware({ clientOrigin, isVercel }) {
  const allowedOrigins = String(clientOrigin || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  const allowedHosts = new Set(
    allowedOrigins
      .filter((o) => o !== '*')
      .map((o) => bareHost(o))
      .filter(Boolean)
  );
  // Always treat the production hall-ticket host as trusted.
  allowedHosts.add('hallticket-records.rguktong.in');
  allowedHosts.add('rguktong.ac.in');

  return (req, res, next) => {
    const path = String(req.path || req.url || '');
    if (path.startsWith('/api/admin') || path.startsWith('/admin')) {
      // Cookie/session admin UI — Origin checks cause false 403s on www/aliases.
      return next();
    }

    const dynamicCors = cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }

        const originHost = bareHost(origin);
        if (originHost && (originHost === requestHost(req) || allowedHosts.has(originHost))) {
          return callback(null, true);
        }

        // Preview deploys only — set ALLOW_VERCEL_PREVIEWS=1. Never open in production by default.
        const allowVercelPreviews =
          String(process.env.ALLOW_VERCEL_PREVIEWS || '').trim() === '1';
        if (
          allowVercelPreviews &&
          isVercel &&
          /^https:\/\/[\w.-]+\.vercel\.app$/i.test(origin)
        ) {
          return callback(null, true);
        }

        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      credentials: true,
    });

    return dynamicCors(req, res, next);
  };
}

module.exports = { createCorsMiddleware, normalizeOrigin };
