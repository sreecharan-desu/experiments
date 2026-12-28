'use strict';

const crypto = require('crypto');

const COOKIE_NAME = 'rgukt_admin';
const MAX_AGE_SEC = 60 * 60 * 12; // 12 hours

function getSecret() {
  return String(process.env.ADMIN_SESSION_SECRET || '').trim();
}

function sign(payloadB64) {
  return crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
}

function createSessionToken(email) {
  const csrf = crypto.randomBytes(18).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      email: String(email).trim().toLowerCase(),
      exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC,
      csrf,
    }),
    'utf8'
  ).toString('base64url');
  return { token: `${payload}.${sign(payload)}`, csrf };
}

function readSessionToken(token) {
  if (!getSecret() || !token) return null;
  const [payload, sig] = String(token).split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.email || !data?.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    if (!data.csrf) return null;
    return data;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (!k) return;
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      // Malformed %-escape in some unrelated cookie; keep the raw value instead of throwing.
      out[k] = v;
    }
  });
  return out;
}

function setSessionCookie(res, token) {
  const secure = Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';
  const value = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/api/admin',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${MAX_AGE_SEC}`,
  ];
  if (secure) value.push('Secure');
  res.setHeader('Set-Cookie', value.join('; '));
}

function clearSessionCookie(res) {
  const secure = Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';
  const value = [`${COOKIE_NAME}=`, 'Path=/api/admin', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (secure) value.push('Secure');
  res.setHeader('Set-Cookie', value.join('; '));
}

function getSession(req) {
  const cookies = parseCookies(req);
  return readSessionToken(cookies[COOKIE_NAME]);
}

module.exports = {
  COOKIE_NAME,
  MAX_AGE_SEC,
  createSessionToken,
  getSession,
  setSessionCookie,
  clearSessionCookie,
};
