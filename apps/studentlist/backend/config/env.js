'use strict';

/**
 * Environment validation — fail fast locally, soft-warn on Vercel cold starts.
 */

function loadEnv() {
  const isVercel = Boolean(process.env.VERCEL);
  const nodeEnv = process.env.NODE_ENV || (isVercel ? 'production' : 'development');

  const env = {
    NODE_ENV: nodeEnv,
    PORT: Number(process.env.PORT) || 5000,
    MONGODB_URI: String(process.env.MONGODB_URI || '').trim(),
    CLIENT_ORIGIN: String(process.env.CLIENT_ORIGIN || 'http://localhost:5173').trim(),
    DEFAULT_TRACK: String(process.env.DEFAULT_TRACK || 'MPC').trim().toUpperCase(),
    ACADEMIC_YEAR: String(process.env.ACADEMIC_YEAR || '2026-27, Semester I').trim(),
    ADMIN_EMAIL: String(process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
    ADMIN_PASSWORD_HASH: String(process.env.ADMIN_PASSWORD_HASH || '').trim(),
    ADMIN_SESSION_SECRET: String(process.env.ADMIN_SESSION_SECRET || '').trim(),
    VERCEL: isVercel,
  };

  if (env.DEFAULT_TRACK !== 'MPC' && env.DEFAULT_TRACK !== 'MBIPC') {
    env.DEFAULT_TRACK = 'MPC';
  }

  if (!env.MONGODB_URI) {
    const msg = 'MONGODB_URI is required';
    if (!isVercel) {
      console.error(`${msg}`);
      process.exit(1);
    }
    console.warn(`${msg} — API will return 503 until configured`);
  }

  return env;
}

module.exports = { loadEnv };
