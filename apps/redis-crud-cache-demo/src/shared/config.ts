export const APP_CONFIG = Symbol('APP_CONFIG');
export const OUTBOX_WORKER = Symbol('OUTBOX_WORKER');

export type CacheScope = 'products' | 'categories';

export interface AppConfig {
  nodeEnv: string;
  isProduction: boolean;
  logLevel: string;
  vendorPort: number;
  customerPort: number;
  db: {
    host: string;
    port: number;
    user: string;
    password: string;
    name: string;
    ssl: boolean;
    poolMax: number;
    migrationsRun: boolean;
    logSql: boolean;
  };
  redis: {
    host: string;
    port: number;
    password: string;
    db: number;
    tls: boolean;
    prefix: string;
    connectTimeoutMs: number;
    maxRetries: number;
  };
  cache: {
    enabled: boolean;
    singleFlight: boolean;
    localEnabled: boolean;
    localTtlMs: number;
    productTtl: number;
    listTtl: number;
    searchTtl: number;
    categoryTtl: number;
    negativeTtl: number;
  };
  outbox: {
    enabled: boolean;
    pollIntervalMs: number;
  };
  http: {
    corsOrigins: string[];
    rateLimitEnabled: boolean;
    rateLimitMax: number;
    rateLimitWindowMs: number;
    bodyLimitBytes: number;
    trustProxy: boolean;
  };
}

/**
 * Reads and validates every environment variable once. The app fails fast on a
 * bad value instead of discovering it on the first request.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = read(env, 'NODE_ENV', 'development');
  const isProduction = nodeEnv === 'production';
  const corsOrigins = csv(env, 'CORS_ORIGINS', isProduction ? undefined : '*');

  if (isProduction && corsOrigins.includes('*')) {
    throw new Error('CORS_ORIGINS must list explicit origins in production');
  }

  return {
    nodeEnv,
    isProduction,
    logLevel: read(env, 'LOG_LEVEL', 'info'),
    vendorPort: integer(env, 'VENDOR_PORT', 3001, 1, 65_535),
    customerPort: integer(env, 'CUSTOMER_PORT', 3002, 1, 65_535),
    db: {
      host: read(env, 'DB_HOST', '127.0.0.1'),
      port: integer(env, 'DB_PORT', 5432, 1, 65_535),
      user: read(env, 'DB_USER', env.USER ?? 'postgres'),
      password: env.DB_PASSWORD ?? '',
      name: read(env, 'DB_NAME', 'redis_crud_demo'),
      ssl: bool(env, 'DB_SSL', false),
      poolMax: integer(env, 'DB_POOL_MAX', 20, 1, 500),
      migrationsRun: bool(env, 'DB_MIGRATIONS_RUN', false),
      logSql: bool(env, 'DB_LOG_SQL', false),
    },
    redis: {
      host: read(env, 'REDIS_HOST', '127.0.0.1'),
      port: integer(env, 'REDIS_PORT', 6379, 1, 65_535),
      password: env.REDIS_PASSWORD ?? '',
      db: integer(env, 'REDIS_DB', 0, 0, 15),
      tls: bool(env, 'REDIS_TLS', false),
      prefix: read(env, 'REDIS_KEY_PREFIX', 'demo'),
      connectTimeoutMs: integer(env, 'REDIS_CONNECT_TIMEOUT_MS', 1000, 50, 60_000),
      maxRetries: integer(env, 'REDIS_MAX_RETRIES', 1, 0, 20),
    },
    cache: {
      enabled: bool(env, 'CACHE_ENABLED', true),
      singleFlight: bool(env, 'SINGLE_FLIGHT_ENABLED', true),
      localEnabled: bool(env, 'LOCAL_CACHE_ENABLED', true),
      localTtlMs: integer(env, 'LOCAL_CACHE_TTL_MS', 2000, 100, 60_000),
      productTtl: integer(env, 'PRODUCT_CACHE_TTL_SECONDS', 300, 1, 86_400),
      listTtl: integer(env, 'PRODUCT_LIST_CACHE_TTL_SECONDS', 120, 1, 86_400),
      searchTtl: integer(env, 'PRODUCT_SEARCH_CACHE_TTL_SECONDS', 60, 1, 86_400),
      categoryTtl: integer(env, 'CATEGORY_CACHE_TTL_SECONDS', 1800, 1, 86_400),
      negativeTtl: integer(env, 'NEGATIVE_CACHE_TTL_SECONDS', 30, 1, 3600),
    },
    outbox: {
      enabled: bool(env, 'OUTBOX_WORKER_ENABLED', true),
      pollIntervalMs: integer(env, 'OUTBOX_POLL_INTERVAL_MS', 500, 50, 60_000),
    },
    http: {
      corsOrigins,
      rateLimitEnabled: bool(env, 'RATE_LIMIT_ENABLED', true),
      rateLimitMax: integer(env, 'RATE_LIMIT_MAX', 300, 1, 1_000_000),
      rateLimitWindowMs: integer(env, 'RATE_LIMIT_WINDOW_MS', 60_000, 1000, 3_600_000),
      bodyLimitBytes: integer(env, 'BODY_LIMIT_BYTES', 1_048_576, 1024, 50_000_000),
      trustProxy: bool(env, 'TRUST_PROXY', false),
    },
  };
}

function read(env: NodeJS.ProcessEnv, name: string, fallback?: string): string {
  const value = env[name]?.trim();
  if (value) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable: ${name}`);
}

function integer(
  env: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return value;
}

function bool(env: NodeJS.ProcessEnv, name: string, fallback: boolean): boolean {
  const raw = env[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  if (['1', 'true', 'yes', 'on'].includes(raw)) return true;
  if (['0', 'false', 'no', 'off'].includes(raw)) return false;
  throw new Error(`${name} must be true or false`);
}

function csv(env: NodeJS.ProcessEnv, name: string, fallback?: string): string[] {
  const raw = env[name]?.trim() || fallback;
  if (!raw) throw new Error(`Missing required environment variable: ${name}`);
  return raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}
