import Redis from 'ioredis';
import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { DEMO_PASSWORD, DEMO_USERNAME, upsertDemoUser } from '../src/shared/auth/demo-account';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../src/shared/app';
import type { AppConfig } from '../src/shared/config';
import { loadConfig } from '../src/shared/config';
import { CustomerModule } from '../src/customer/customer.module';
import { VendorModule } from '../src/vendor/vendor.module';

export type AppKind = 'vendor' | 'customer';

let vendorToken = '';

export interface TestApp {
  kind: AppKind;
  app: NestFastifyApplication;
  config: AppConfig;
  url: string;
  close: () => Promise<void>;
}

export async function startTestApp(
  kind: AppKind,
  overrides: Record<string, string> = {},
): Promise<TestApp> {
  const previous: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(overrides)) {
    previous[key] = process.env[key];
    process.env[key] = value;
  }

  let app: NestFastifyApplication | undefined;
  try {
    const config = loadConfig();
    app = await createApp(
      kind === 'vendor' ? VendorModule : CustomerModule,
      config,
      { shutdownHooks: false },
    );
    await app.listen(0, '127.0.0.1');

    const address = app.getHttpAdapter().getInstance().server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    if (!port) throw new Error('Test app did not bind a port');
    const url = `http://127.0.0.1:${port}`;

    if (kind === 'vendor') {
      await upsertDemoUser(app.get(DataSource));
      const login = await requestJson<{ token: string }>(`${url}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: DEMO_USERNAME, password: DEMO_PASSWORD }),
      });
      if (login.status !== 200 || !login.body?.token) {
        throw new Error(`vendor login failed: ${login.status} ${JSON.stringify(login.body)}`);
      }
      vendorToken = login.body.token;
    }

    return {
      kind,
      app,
      config,
      url,
      close: async () => {
        await app?.close();
        restore(previous);
      },
    };
  } catch (error) {
    await app?.close().catch(() => undefined);
    restore(previous);
    throw error;
  }
}

/** Fresh schema per e2e suite; migrations create the tables on app start. */
export async function resetTestDatabase(): Promise<void> {
  const client = new Client({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? process.env.USER ?? 'postgres',
    password: process.env.DB_PASSWORD || undefined,
    database: process.env.DB_NAME ?? 'redis_crud_demo_test',
  });

  await client.connect();
  try {
    await client.query('DROP SCHEMA public CASCADE');
    await client.query('CREATE SCHEMA public');
  } finally {
    await client.end();
  }
}

export async function flushTestRedis(): Promise<void> {
  const redis = new Redis({
    host: process.env.REDIS_HOST ?? '127.0.0.1',
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    db: Number(process.env.REDIS_DB ?? 3),
    tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
    enableOfflineQueue: true,
    maxRetriesPerRequest: 1,
  });
  try {
    await redis.flushdb();
  } finally {
    redis.disconnect();
  }
}

export async function truncateAll(app: TestApp): Promise<void> {
  await app.app
    .get(DataSource)
    .query('TRUNCATE TABLE cache_outbox, products, categories RESTART IDENTITY CASCADE');
}

export function vendorHeaders(contentType = false): Record<string, string> {
  const headers: Record<string, string> = {
    authorization: `Bearer ${vendorToken}`,
  };
  if (contentType) headers['content-type'] = 'application/json';
  return headers;
}

export interface JsonResponse<T = unknown> {
  status: number;
  body: T;
  headers: Headers;
}

export async function requestJson<T = unknown>(
  url: string,
  init?: RequestInit,
): Promise<JsonResponse<T>> {
  const response = await fetch(url, init);
  const text = await response.text();
  let body: unknown = undefined;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  return { status: response.status, body: body as T, headers: response.headers };
}

export async function createCategory(
  vendorUrl: string,
  name = 'Test Category',
  slug = 'test-category',
): Promise<{ id: number; name: string; slug: string }> {
  const response = await requestJson<{ id: number; name: string; slug: string }>(
    `${vendorUrl}/api/v1/categories`,
    {
      method: 'POST',
      headers: vendorHeaders(true),
      body: JSON.stringify({ name, slug }),
    },
  );
  if (response.status !== 201) {
    throw new Error(
      `createCategory failed: ${response.status} ${JSON.stringify(response.body)}`,
    );
  }
  return response.body;
}

export async function createProduct(
  vendorUrl: string,
  categoryId: number,
  overrides: Record<string, unknown> = {},
): Promise<{ id: number; name: string; categoryId: number }> {
  const response = await requestJson<{
    id: number;
    name: string;
    categoryId: number;
  }>(`${vendorUrl}/api/v1/products`, {
    method: 'POST',
    headers: vendorHeaders(true),
    body: JSON.stringify({
      name: 'Test Product',
      description: 'A product used by the test suite',
      priceCents: 12_345,
      stock: 7,
      categoryId,
      ...overrides,
    }),
  });
  if (response.status !== 201) {
    throw new Error(
      `createProduct failed: ${response.status} ${JSON.stringify(response.body)}`,
    );
  }
  return response.body;
}

export async function metricsText(appUrl: string): Promise<string> {
  return (await fetch(`${appUrl}/metrics`)).text();
}

export function metricSum(
  text: string,
  name: string,
  filters: Record<string, string> = {},
): number {
  let sum = 0;
  for (const line of text.split('\n')) {
    if (!line.startsWith(name)) continue;
    const rest = line.slice(name.length);
    if (rest && !rest.startsWith('{') && !rest.startsWith(' ')) continue;
    const space = line.lastIndexOf(' ');
    if (space === -1) continue;
    const labels = line.slice(name.length, space);
    if (
      Object.entries(filters).every(([key, value]) =>
        labels.includes(`${key}="${value}"`),
      )
    ) {
      const value = Number(line.slice(space + 1));
      if (Number.isFinite(value)) sum += value;
    }
  }
  return sum;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitFor<T>(
  check: () => Promise<T | null | undefined | false>,
  options: { timeoutMs?: number; intervalMs?: number; label?: string } = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 3000;
  const intervalMs = options.intervalMs ?? 25;
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      const result = await check();
      if (result) return result as T;
    } catch (error) {
      lastError = error;
    }
    await sleep(intervalMs);
  }
  throw new Error(
    `${options.label ?? 'condition'} not met within ${timeoutMs}ms` +
      (lastError ? `: ${String(lastError)}` : ''),
  );
}

function restore(previous: Record<string, string | undefined>): void {
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
