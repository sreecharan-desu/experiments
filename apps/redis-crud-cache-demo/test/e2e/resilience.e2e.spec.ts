import { DataSource } from 'typeorm';
import {
  createCategory,
  createProduct,
  flushTestRedis,
  metricSum,
  metricsText,
  requestJson,
  resetTestDatabase,
  sleep,
  startTestApp,
  TestApp,
  truncateAll,
} from '../helpers';
import { CacheOutbox } from '../../src/shared/database/entities';
import { OutboxService } from '../../src/shared/outbox/outbox.service';
import { Product } from '../../src/shared/database/entities';

describe('cache resilience', () => {
  let vendor: TestApp;
  let customer: TestApp;
  let categoryId: number;

  beforeAll(async () => {
    await resetTestDatabase();
    vendor = await startTestApp('vendor');
    customer = await startTestApp('customer');
  });

  afterAll(async () => {
    await customer?.close();
    await vendor?.close();
  });

  beforeEach(async () => {
    await truncateAll(vendor);
    await flushTestRedis();
    const category = await createCategory(vendor.url);
    categoryId = category.id;
  });

  it('coalesces concurrent cold reads into one loader call', async () => {
    const product = await createProduct(vendor.url, categoryId, {
      name: 'Concurrent Product',
    });
    const dbBefore = metricSum(
      await metricsText(customer.url),
      'demo_db_queries_total',
    );

    const responses = await Promise.all(
      Array.from({ length: 30 }, () =>
        requestJson<{ id: number }>(
          `${customer.url}/api/v1/products/${product.id}`,
        ),
      ),
    );

    expect(responses.every((response) => response.status === 200)).toBe(true);
    const dbAfter = metricSum(
      await metricsText(customer.url),
      'demo_db_queries_total',
    );
    expect(dbAfter - dbBefore).toBeLessThanOrEqual(3);
    expect(
      metricSum(await metricsText(customer.url), 'demo_cache_coalesced_total'),
    ).toBeGreaterThanOrEqual(20);
  });

  it('repopulates after the product cache TTL expires', async () => {
    const shortTtl = await startTestApp('customer', {
      PRODUCT_CACHE_TTL_SECONDS: '1',
      LOCAL_CACHE_ENABLED: 'false',
    });
    try {
      const product = await createProduct(vendor.url, categoryId, {
        name: 'TTL Product',
      });

      const warm = await requestJson(
        `${shortTtl.url}/api/v1/products/${product.id}`,
      );
      expect(warm.status).toBe(200);
      const dbWarm = metricSum(
        await metricsText(shortTtl.url),
        'demo_db_queries_total',
      );

      await sleep(1200);
      const afterExpiry = await requestJson(
        `${shortTtl.url}/api/v1/products/${product.id}`,
      );
      expect(afterExpiry.status).toBe(200);
      expect(
        metricSum(await metricsText(shortTtl.url), 'demo_db_queries_total'),
      ).toBeGreaterThan(dbWarm);
    } finally {
      await shortTtl.close();
    }
  });

  it('falls back to Postgres when Redis is unavailable', async () => {
    const brokenCache = await startTestApp('customer', {
      REDIS_PORT: '6390',
      REDIS_CONNECT_TIMEOUT_MS: '200',
      REDIS_MAX_RETRIES: '1',
      LOCAL_CACHE_ENABLED: 'false',
    });
    try {
      const product = await createProduct(vendor.url, categoryId, {
        name: 'Redis Down Product',
      });
      const errorsBefore = metricSum(
        await metricsText(brokenCache.url),
        'demo_cache_errors_total',
      );

      const first = await requestJson<{ name: string }>(
        `${brokenCache.url}/api/v1/products/${product.id}`,
      );
      expect(first.status).toBe(200);
      expect(first.body.name).toBe('Redis Down Product');

      const second = await requestJson<{ name: string }>(
        `${brokenCache.url}/api/v1/products/${product.id}`,
      );
      expect(second.status).toBe(200);

      expect(
        metricSum(await metricsText(brokenCache.url), 'demo_cache_errors_total'),
      ).toBeGreaterThan(errorsBefore);
      expect(
        metricSum(await metricsText(brokenCache.url), 'demo_db_queries_total'),
      ).toBeGreaterThanOrEqual(2);
    } finally {
      await brokenCache.close();
    }
  });

  it('recovers a pending invalidation through the outbox poller', async () => {
    const product = await createProduct(vendor.url, categoryId, {
      name: 'Before Outbox',
    });
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);

    const dataSource = vendor.app.get(DataSource);
    await dataSource.getRepository(Product).update(product.id, {
      name: 'Recovered By Outbox',
    });

    const outbox = dataSource.getRepository(CacheOutbox);
    const event = await outbox.save(
      outbox.create({
        scope: 'products',
        publishedAt: null,
        attempts: 0,
        lastError: null,
      }),
    );
    expect(event.publishedAt).toBeNull();

    await vendor.app.get(OutboxService).poll();

    const refreshed = await outbox.findOneBy({ id: event.id });
    expect(refreshed?.publishedAt).not.toBeNull();

    const read = await requestJson<{ name: string }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(read.status).toBe(200);
    expect(read.body.name).toBe('Recovered By Outbox');
  });

  it('handles duplicate invalidation events idempotently', async () => {
    const product = await createProduct(vendor.url, categoryId, {
      name: 'Before Duplicate',
    });
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);

    const dataSource = vendor.app.get(DataSource);
    await dataSource.getRepository(Product).update(product.id, {
      name: 'After Duplicate',
    });

    const outbox = dataSource.getRepository(CacheOutbox);
    await outbox.save(
      outbox.create({
        scope: 'products',
        publishedAt: null,
        attempts: 0,
        lastError: null,
      }),
    );
    await outbox.save(
      outbox.create({
        scope: 'products',
        publishedAt: null,
        attempts: 0,
        lastError: null,
      }),
    );

    await vendor.app.get(OutboxService).poll();

    const read = await requestJson<{ name: string }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(read.status).toBe(200);
    expect(read.body.name).toBe('After Duplicate');
  });
});
