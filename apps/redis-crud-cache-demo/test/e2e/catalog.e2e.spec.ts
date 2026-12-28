import {
  createCategory,
  createProduct,
  flushTestRedis,
  metricSum,
  metricsText,
  requestJson,
  resetTestDatabase,
  startTestApp,
  TestApp,
  truncateAll,
  vendorHeaders,
  waitFor,
} from '../helpers';

describe('catalog cross-app cache behavior', () => {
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

  it('serves the first read from Postgres and the second from Redis', async () => {
    const product = await createProduct(vendor.url, categoryId);

    const first = await requestJson<{ id: number; name: string }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(first.status).toBe(200);
    expect(first.body.id).toBe(product.id);

    const dbAfterFirst = metricSum(
      await metricsText(customer.url),
      'demo_db_queries_total',
    );
    expect(dbAfterFirst).toBeGreaterThan(0);

    const second = await requestJson<{ id: number; name: string }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(second.status).toBe(200);
    const dbAfterSecond = metricSum(
      await metricsText(customer.url),
      'demo_db_queries_total',
    );
    expect(dbAfterSecond).toBe(dbAfterFirst);

    const text = await metricsText(customer.url);
    expect(
      metricSum(text, 'demo_cache_requests_total', { result: 'hit' }),
    ).toBeGreaterThan(0);
  });

  it('shows an update from the vendor app immediately in the customer app', async () => {
    const product = await createProduct(vendor.url, categoryId);
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);

    const update = await requestJson<{ name: string; priceCents: number }>(
      `${vendor.url}/api/v1/products/${product.id}`,
      {
        method: 'PATCH',
        headers: vendorHeaders(true),
        body: JSON.stringify({ name: 'Renamed by vendor', priceCents: 77_700 }),
      },
    );
    expect(update.status).toBe(200);

    const read = await requestJson<{ name: string; priceCents: number }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(read.status).toBe(200);
    expect(read.body.name).toBe('Renamed by vendor');
    expect(read.body.priceCents).toBe(77_700);
  });

  it('does not serve a deleted product and negative-caches the 404', async () => {
    const product = await createProduct(vendor.url, categoryId);
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);

    const deleted = await requestJson(
      `${vendor.url}/api/v1/products/${product.id}`,
      { method: 'DELETE', headers: vendorHeaders() },
    );
    expect(deleted.status).toBe(204);

    const first = await requestJson(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(first.status).toBe(404);
    const dbAfterFirst = metricSum(
      await metricsText(customer.url),
      'demo_db_queries_total',
    );

    const second = await requestJson(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(second.status).toBe(404);
    const dbAfterSecond = metricSum(
      await metricsText(customer.url),
      'demo_db_queries_total',
    );
    expect(dbAfterSecond).toBe(dbAfterFirst);
  });

  it('deletes a category and its products together', async () => {
    const product = await createProduct(vendor.url, categoryId, {
      name: 'Cascade Product',
    });
    await requestJson(`${customer.url}/api/v1/products/${product.id}`);
    await requestJson(
      `${customer.url}/api/v1/products?categoryId=${categoryId}`,
    );
    await requestJson(`${customer.url}/api/v1/categories`);

    const deleted = await requestJson(
      `${vendor.url}/api/v1/categories/${categoryId}`,
      { method: 'DELETE', headers: vendorHeaders() },
    );
    expect(deleted.status).toBe(204);

    const productRead = await requestJson(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(productRead.status).toBe(404);

    const list = await requestJson<{
      items: Array<{ id: number }>;
      total: number;
    }>(`${customer.url}/api/v1/products?categoryId=${categoryId}`);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(0);

    const categories = await requestJson<{ items: Array<{ id: number }> }>(
      `${customer.url}/api/v1/categories`,
    );
    expect(categories.status).toBe(200);
    expect(
      categories.body.items.some((item) => item.id === categoryId),
    ).toBe(false);
  });

  it('invalidates list and search caches after a product update', async () => {
    const first = await createProduct(vendor.url, categoryId, {
      name: 'Cache List Alpha',
    });
    await createProduct(vendor.url, categoryId, { name: 'Cache List Beta' });

    const before = await requestJson<{ items: Array<{ name: string }> }>(
      `${customer.url}/api/v1/products?q=Cache%20List&limit=10`,
    );
    expect(before.status).toBe(200);
    expect(before.body.items.map((item) => item.name)).toContain(
      'Cache List Alpha',
    );

    const dbBeforeUpdate = metricSum(
      await metricsText(customer.url),
      'demo_db_queries_total',
    );
    await requestJson(`${vendor.url}/api/v1/products/${first.id}`, {
      method: 'PATCH',
      headers: vendorHeaders(true),
      body: JSON.stringify({ name: 'Cache List Alpha Updated' }),
    });

    const after = await requestJson<{ items: Array<{ name: string }> }>(
      `${customer.url}/api/v1/products?q=Cache%20List&limit=10`,
    );
    expect(after.status).toBe(200);
    expect(after.body.items.map((item) => item.name)).toContain(
      'Cache List Alpha Updated',
    );
    expect(
      metricSum(await metricsText(customer.url), 'demo_db_queries_total'),
    ).toBeGreaterThan(dbBeforeUpdate);
  });

  it('recomposes category data after a category rename without touching product keys', async () => {
    const product = await createProduct(vendor.url, categoryId, {
      name: 'Category Rename Product',
    });
    const before = await requestJson<{ category: { name: string } }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(before.body.category.name).toBe('Test Category');

    const renamed = await requestJson(
      `${vendor.url}/api/v1/categories/${categoryId}`,
      {
        method: 'PATCH',
        headers: vendorHeaders(true),
        body: JSON.stringify({ name: 'Renamed Category' }),
      },
    );
    expect(renamed.status).toBe(200);

    const after = await requestJson<{ category: { name: string } }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(after.status).toBe(200);
    expect(after.body.category.name).toBe('Renamed Category');
  });

  it('protects vendor routes with a sign-in session and leaves customer reads public', async () => {
    const missing = await requestJson(`${vendor.url}/api/v1/products`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'No Key',
        priceCents: 100,
        stock: 1,
        categoryId,
      }),
    });
    expect(missing.status).toBe(401);

    const wrong = await requestJson(`${vendor.url}/api/v1/products`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer not-a-session' },
      body: JSON.stringify({
        name: 'Wrong Key',
        priceCents: 100,
        stock: 1,
        categoryId,
      }),
    });
    expect(wrong.status).toBe(401);

    const created = await requestJson<{ id: number }>(
      `${vendor.url}/api/v1/products`,
      {
        method: 'POST',
        headers: vendorHeaders(true),
        body: JSON.stringify({
          name: 'Authorized Product',
          priceCents: 100,
          stock: 1,
          categoryId,
        }),
      },
    );
    expect(created.status).toBe(201);

    const publicRead = await requestJson(
      `${customer.url}/api/v1/products/${created.body.id}`,
    );
    expect(publicRead.status).toBe(200);
  });

  it('allows browser preflight for every vendor write method', async () => {
    const preflight = await fetch(`${vendor.url}/api/v1/products/1`, {
      method: 'OPTIONS',
      headers: {
        origin: 'http://127.0.0.1:3000',
        'access-control-request-method': 'DELETE',
        'access-control-request-headers': 'authorization,content-type',
      },
    });

    expect(preflight.status).toBe(204);
    const allowed = preflight.headers.get('access-control-allow-methods') ?? '';
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      expect(allowed).toContain(method);
    }
    expect(preflight.headers.get('access-control-allow-headers')).toContain(
      'authorization',
    );
  });

  it('clears the customer in-process cache after a vendor write', async () => {
    const product = await createProduct(vendor.url, categoryId, {
      name: 'L1 Before',
    });
    const warm = await requestJson<{ name: string }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(warm.status).toBe(200);

    const infoBefore = await requestJson<{ localEntries: number }>(
      `${customer.url}/api/v1/cache/info`,
    );
    expect(infoBefore.body.localEntries).toBeGreaterThan(0);

    const updated = await requestJson(
      `${vendor.url}/api/v1/products/${product.id}`,
      {
        method: 'PATCH',
        headers: vendorHeaders(true),
        body: JSON.stringify({ name: 'L1 After' }),
      },
    );
    expect(updated.status).toBe(200);

    await waitFor(
      async () => {
        const info = await requestJson<{ localEntries: number }>(
          `${customer.url}/api/v1/cache/info`,
        );
        return info.body.localEntries === 0;
      },
      { timeoutMs: 1500, label: 'customer L1 clear' },
    );

    const read = await requestJson<{ name: string }>(
      `${customer.url}/api/v1/products/${product.id}`,
    );
    expect(read.status).toBe(200);
    expect(read.body.name).toBe('L1 After');
  });

  it('exposes Prometheus metrics and cache info', async () => {
    const text = await metricsText(customer.url);
    expect(text).toContain('demo_http_requests_total');
    expect(text).toContain('demo_cache_requests_total');

    const info = await requestJson<{ enabled: boolean }>(
      `${customer.url}/api/v1/cache/info`,
    );
    expect(info.status).toBe(200);
    expect(info.body.enabled).toBe(true);
  });
});
