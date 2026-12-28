process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'error';

process.env.DB_HOST = process.env.DB_HOST ?? '127.0.0.1';
process.env.DB_PORT = process.env.DB_PORT ?? '5432';
process.env.DB_NAME = process.env.DB_NAME ?? 'redis_crud_demo_test';
process.env.DB_MIGRATIONS_RUN = 'true';
process.env.DB_LOG_SQL = 'false';

process.env.REDIS_HOST = process.env.REDIS_HOST ?? '127.0.0.1';
process.env.REDIS_PORT = process.env.REDIS_PORT ?? '6379';
process.env.REDIS_DB = '3';
process.env.REDIS_KEY_PREFIX = 'demo-test';

process.env.CACHE_ENABLED = 'true';
process.env.SINGLE_FLIGHT_ENABLED = 'true';
process.env.OUTBOX_WORKER_ENABLED = 'false';
process.env.OUTBOX_POLL_INTERVAL_MS = '100';

process.env.CORS_ORIGINS = '*';
process.env.SWAGGER_ENABLED = 'false';

process.env.PRODUCT_CACHE_TTL_SECONDS = '300';
process.env.PRODUCT_LIST_CACHE_TTL_SECONDS = '120';
process.env.PRODUCT_SEARCH_CACHE_TTL_SECONDS = '60';
process.env.CATEGORY_CACHE_TTL_SECONDS = '1800';
process.env.NEGATIVE_CACHE_TTL_SECONDS = '30';
process.env.LOCAL_CACHE_ENABLED = 'true';
process.env.LOCAL_CACHE_TTL_MS = '2000';
