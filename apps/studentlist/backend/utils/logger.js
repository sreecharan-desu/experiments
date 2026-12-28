'use strict';

/**
 * Minimal structured logger — JSON in production, readable locally.
 */

function serialize(level, message, meta) {
  const entry = {
    level,
    msg: message,
    time: new Date().toISOString(),
    ...(meta && typeof meta === 'object' ? meta : {}),
  };

  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    return JSON.stringify(entry);
  }

  const extra = meta ? ` ${JSON.stringify(meta)}` : '';
  return `[${entry.time}] ${level.toUpperCase()} ${message}${extra}`;
}

const logger = {
  info(message, meta) {
    console.log(serialize('info', message, meta));
  },
  warn(message, meta) {
    console.warn(serialize('warn', message, meta));
  },
  error(message, meta) {
    console.error(serialize('error', message, meta));
  },
};

module.exports = { logger };
