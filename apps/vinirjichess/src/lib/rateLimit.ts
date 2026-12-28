/**
 * Simple in-memory rate limiting
 * For production, consider using Redis or Vercel Edge Config
 */

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up old entries every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 10 * 60 * 1000);

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Check if request is within rate limit
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now();
  const record = rateLimitStore.get(identifier);

  if (!record || now > record.resetTime) {
    // Create new record
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + config.windowMs,
    });

    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests - 1,
      reset: now + config.windowMs,
    };
  }

  // Check if limit exceeded
  if (record.count >= config.maxRequests) {
    return {
      success: false,
      limit: config.maxRequests,
      remaining: 0,
      reset: record.resetTime,
    };
  }

  // Increment count
  record.count++;

  return {
    success: true,
    limit: config.maxRequests,
    remaining: config.maxRequests - record.count,
    reset: record.resetTime,
  };
}

/**
 * Get client IP from request headers
 * Works with Vercel and other hosting providers
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const real = req.headers.get('x-real-ip');
  const cfConnecting = req.headers.get('cf-connecting-ip'); // Cloudflare

  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  if (real) {
    return real;
  }

  if (cfConnecting) {
    return cfConnecting;
  }

  return 'unknown';
}

/**
 * Preset rate limit configurations
 */
export const RATE_LIMITS = {
  // Strict limits for sensitive operations
  REGISTER: { maxRequests: 5, windowMs: 15 * 60 * 1000 }, // 5 per 15 minutes
  LOGIN: { maxRequests: 10, windowMs: 15 * 60 * 1000 }, // 10 per 15 minutes

  // Moderate limits for game operations
  GAME_SAVE: { maxRequests: 30, windowMs: 60 * 1000 }, // 30 per minute
  GAME_ANALYZE: { maxRequests: 20, windowMs: 60 * 1000 }, // 20 per minute

  // Generous limits for reads
  PROFILE: { maxRequests: 100, windowMs: 60 * 1000 },
  GAMES_LIST: { maxRequests: 50, windowMs: 60 * 1000 },
  TOURNAMENT_GET: { maxRequests: 40, windowMs: 60 * 1000 },
  PUZZLE_BATCH: { maxRequests: 10, windowMs: 60 * 1000 },
  PUZZLE_LEADERBOARD: { maxRequests: 30, windowMs: 60 * 1000 },
  PUBLIC_PROFILE: { maxRequests: 60, windowMs: 60 * 1000 },
  PLAYER_AVATARS: { maxRequests: 60, windowMs: 60 * 1000 },
  USERNAME_CHANGE: { maxRequests: 5, windowMs: 60 * 60 * 1000 },
  ACCOUNT_PUSH: { maxRequests: 40, windowMs: 60 * 1000 },
  TEAM_PLAY_REQUEST: { maxRequests: 10, windowMs: 60 * 60 * 1000 },
  FEEDBACK: { maxRequests: 8, windowMs: 15 * 60 * 1000 }, // 8 per 15 minutes
  PASSWORD_RESET: { maxRequests: 5, windowMs: 15 * 60 * 1000 },
} as const;
