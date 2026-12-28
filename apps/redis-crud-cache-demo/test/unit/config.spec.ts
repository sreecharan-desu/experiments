import { loadConfig } from '../../src/shared/config';

const base = {
  NODE_ENV: 'test',
  CORS_ORIGINS: '*',
};

describe('config validation', () => {
  it('applies safe defaults', () => {
    const config = loadConfig(base);
    expect(config.db.port).toBe(5432);
    expect(config.redis.db).toBe(0);
    expect(config.cache.productTtl).toBe(300);
    expect(config.http.rateLimitEnabled).toBe(true);
    expect(config.db.migrationsRun).toBe(false);
  });

  it('rejects wildcard CORS in production', () => {
    expect(() =>
      loadConfig({
        ...base,
        NODE_ENV: 'production',
        CORS_ORIGINS: '*',
      }),
    ).toThrow(/CORS_ORIGINS/);
  });

  it('rejects a non-numeric port', () => {
    expect(() => loadConfig({ ...base, DB_PORT: 'not-a-port' })).toThrow(
      /DB_PORT/,
    );
  });
});
