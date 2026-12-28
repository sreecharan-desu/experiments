/**
 * Lightweight sliding-window rate limiter (per IP).
 * Works in-process — good enough for single-region Vercel + local dev.
 * Enumeration of student IDs is the main threat this slows down.
 */

function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();

  // Periodic cleanup to avoid unbounded growth in long-lived processes
  const cleanupEvery = Math.max(windowMs, 60_000);
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (now - entry.start >= windowMs) hits.delete(key);
    }
  }, cleanupEvery).unref?.();

  return function rateLimit(req, res, next) {
    const ip =
      req.ip ||
      req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      'unknown';

    const now = Date.now();
    let entry = hits.get(ip);

    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, count: 0 };
      hits.set(ip, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader(
      'X-RateLimit-Reset',
      String(Math.ceil((entry.start + windowMs) / 1000))
    );

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.start + windowMs - now) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        success: false,
        message: message || 'Too many requests. Please try again later.',
      });
    }

    return next();
  };
}

module.exports = { createRateLimiter };
