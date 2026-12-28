'use strict';

const crypto = require('crypto');

const DEFAULT_TTL_SEC = 20 * 60;

function getSecret() {
  return (
    String(process.env.UPLOAD_TOKEN_SECRET || '').trim() ||
    String(process.env.ADMIN_SESSION_SECRET || '').trim()
  );
}

function sign(payloadB64) {
  return crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
}

/**
 * Short-lived HMAC token binding an admission number to a submit attempt.
 * Issued on public lookup; required on hall-ticket POST.
 */
function createUploadToken(admissionNumber, { ttlSec = DEFAULT_TTL_SEC } = {}) {
  const secret = getSecret();
  if (!secret) return null;

  const payload = Buffer.from(
    JSON.stringify({
      a: String(admissionNumber || '').trim().toUpperCase(),
      exp: Math.floor(Date.now() / 1000) + ttlSec,
      n: crypto.randomBytes(8).toString('base64url'),
    }),
    'utf8'
  ).toString('base64url');

  return `${payload}.${sign(payload)}`;
}

function verifyUploadToken(token, admissionNumber) {
  const secret = getSecret();
  if (!secret || !token) return false;

  const [payload, sig] = String(token).split('.');
  if (!payload || !sig) return false;

  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const id = String(admissionNumber || '').trim().toUpperCase();
    if (!data?.a || data.a !== id) return false;
    if (!data?.exp || data.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

module.exports = { createUploadToken, verifyUploadToken, DEFAULT_TTL_SEC };
