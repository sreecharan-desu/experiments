import { execFileSync, spawn, ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import http from 'node:http';
import { performance } from 'node:perf_hooks';

export type ServiceKind = 'vendor' | 'customer';

export interface ServiceHandle {
  kind: ServiceKind;
  port: number;
  url: string;
  child: ChildProcess;
  logs: string[];
}

export interface LoadResult {
  requests: number;
  errors: number;
  durationMs: number;
  rps: number;
  p50: number;
  p95: number;
  p99: number;
  mean: number;
}

export interface MetricLine {
  name: string;
  labels: Record<string, string>;
  value: number;
}

export interface MetricsSnapshot {
  dbQueries: number;
  cacheHits: number;
  cacheMisses: number;
  cacheErrors: number;
  coalesced: number;
  outboxPublished: number;
  outboxFailed: number;
}

export interface ConsistencyResult {
  createMs: number;
  updateMs: number;
  deleteMs: number;
  createWriteMs: number;
  updateWriteMs: number;
  deleteWriteMs: number;
}

const ROOT = process.cwd();

export function ensureBuild(): void {
  const entry = `${ROOT}/dist/customer/main.js`;
  const fs = require('node:fs') as typeof import('node:fs');
  if (!fs.existsSync(entry)) {
    console.log('dist/ missing; building...');
    execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  }
}

export function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

export async function startService(
  kind: ServiceKind,
  port: number,
  env: Record<string, string>,
): Promise<ServiceHandle> {
  const child = spawn(process.execPath, [`dist/${kind}/main.js`], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const logs: string[] = [];
  const capture = (chunk: Buffer): void => {
    for (const line of chunk.toString().split('\n')) {
      if (!line.trim()) continue;
      logs.push(line);
      if (logs.length > 80) logs.shift();
    }
  };
  child.stdout?.on('data', capture);
  child.stderr?.on('data', capture);

  const url = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `${kind} exited with code ${child.exitCode}\n${logs.slice(-20).join('\n')}`,
      );
    }
    try {
      const response = await fetch(`${url}/metrics`);
      if (response.ok) return { kind, port, url, child, logs };
    } catch {
      // Not ready yet.
    }
    await sleep(100);
  }

  child.kill('SIGKILL');
  throw new Error(`${kind} did not become healthy\n${logs.slice(-20).join('\n')}`);
}

export async function stopService(service: ServiceHandle | null): Promise<void> {
  if (!service || service.child.exitCode !== null) return;
  const exited = new Promise<void>((resolve) => {
    service.child.once('exit', () => resolve());
  });
  service.child.kill('SIGTERM');
  await Promise.race([exited, sleep(5000)]);
  if (service.child.exitCode === null) service.child.kill('SIGKILL');
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function httpGet(url: string, agent: http.Agent): Promise<number> {
  return new Promise((resolve, reject) => {
    const request = http.get(url, { agent }, (response) => {
      response.resume();
      response.on('end', () => resolve(response.statusCode ?? 0));
      response.on('error', reject);
    });
    request.on('error', reject);
    request.setTimeout(5000, () => request.destroy(new Error('request timeout')));
  });
}

export async function runLoad(
  url: string,
  options: { durationMs: number; concurrency: number },
): Promise<LoadResult> {
  const agent = new http.Agent({
    keepAlive: true,
    maxSockets: options.concurrency,
  });
  const latencies: number[] = [];
  let errors = 0;
  const started = performance.now();
  const deadline = started + options.durationMs;

  async function worker(): Promise<void> {
    while (performance.now() < deadline) {
      const requestStarted = performance.now();
      try {
        const status = await httpGet(url, agent);
        if (status !== 200) errors += 1;
      } catch {
        errors += 1;
      }
      latencies.push(performance.now() - requestStarted);
    }
  }

  await Promise.all(
    Array.from({ length: options.concurrency }, () => worker()),
  );
  agent.destroy();

  const durationMs = performance.now() - started;
  const sorted = latencies.sort((a, b) => a - b);
  const percentile = (p: number): number => {
    if (sorted.length === 0) return 0;
    const index = Math.min(
      sorted.length - 1,
      Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
    );
    return sorted[index];
  };
  const sum = sorted.reduce((total, value) => total + value, 0);

  return {
    requests: latencies.length,
    errors,
    durationMs,
    rps: latencies.length / (durationMs / 1000),
    p50: percentile(50),
    p95: percentile(95),
    p99: percentile(99),
    mean: latencies.length ? sum / latencies.length : 0,
  };
}

export function parseMetricLines(text: string): MetricLine[] {
  const lines: MetricLine[] = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const space = line.lastIndexOf(' ');
    if (space === -1) continue;
    const head = line.slice(0, space);
    const value = Number(line.slice(space + 1));
    if (!Number.isFinite(value)) continue;
    const brace = head.indexOf('{');
    const name = brace === -1 ? head : head.slice(0, brace);
    const labels: Record<string, string> = {};
    if (brace !== -1) {
      const labelText = head.slice(brace + 1, head.lastIndexOf('}'));
      const regex = /([a-zA-Z_][a-zA-Z0-9_]*)="((?:[^"\\]|\\.)*)"/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(labelText)) !== null) {
        labels[match[1]] = match[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      }
    }
    lines.push({ name, labels, value });
  }
  return lines;
}

export function sumMetric(
  lines: MetricLine[],
  name: string,
  filters: Record<string, string> = {},
): number {
  return lines
    .filter(
      (line) =>
        line.name === name &&
        Object.entries(filters).every(([key, value]) => line.labels[key] === value),
    )
    .reduce((total, line) => total + line.value, 0);
}

export async function metricsSnapshot(baseUrl: string): Promise<MetricsSnapshot> {
  const text = await (await fetch(`${baseUrl}/metrics`)).text();
  const lines = parseMetricLines(text);
  return {
    dbQueries: sumMetric(lines, 'demo_db_queries_total'),
    cacheHits: sumMetric(lines, 'demo_cache_requests_total', {
      result: 'hit',
    }),
    cacheMisses: sumMetric(lines, 'demo_cache_requests_total', {
      result: 'miss',
    }),
    cacheErrors: sumMetric(lines, 'demo_cache_errors_total'),
    coalesced: sumMetric(lines, 'demo_cache_coalesced_total'),
    outboxPublished: sumMetric(lines, 'demo_outbox_events_total', {
      status: 'published',
    }),
    outboxFailed: sumMetric(lines, 'demo_outbox_events_total', {
      status: 'failed',
    }),
  };
}

export function diff(before: MetricsSnapshot, after: MetricsSnapshot): MetricsSnapshot {
  return {
    dbQueries: after.dbQueries - before.dbQueries,
    cacheHits: after.cacheHits - before.cacheHits,
    cacheMisses: after.cacheMisses - before.cacheMisses,
    cacheErrors: after.cacheErrors - before.cacheErrors,
    coalesced: after.coalesced - before.coalesced,
    outboxPublished: after.outboxPublished - before.outboxPublished,
    outboxFailed: after.outboxFailed - before.outboxFailed,
  };
}

interface JsonResult<T> {
  status: number;
  body: T;
  ms: number;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<JsonResult<T>> {
  const started = performance.now();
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
  return {
    status: response.status,
    body: body as T,
    ms: performance.now() - started,
  };
}

async function poll<T>(
  check: () => Promise<T | null>,
  timeoutMs = 5000,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const result = await check();
    if (result !== null) return result;
    await sleep(5);
  }
  throw new Error(`condition not met within ${timeoutMs}ms`);
}

async function vendorAuthorization(vendorUrl: string): Promise<string> {
  const response = await fetchJson<{ token: string }>(`${vendorUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'vendor', password: 'catalog-demo' }),
  });
  if (response.status !== 200 || !response.body.token) {
    throw new Error(`Vendor login failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return `Bearer ${response.body.token}`;
}

export async function runConsistency(
  vendorUrl: string,
  customerUrl: string,
): Promise<ConsistencyResult> {
  const authorization = await vendorAuthorization(vendorUrl);
  const categoryResponse = await fetchJson<{ items: Array<{ id: number }> }>(
    `${vendorUrl}/api/v1/categories`,
    { headers: { authorization } },
  );
  const categoryId = categoryResponse.body.items[0]?.id;
  if (!categoryId) throw new Error('No category available for consistency test');

  const unique = Date.now();
  const createStarted = performance.now();
  const created = await fetchJson<{ id: number; name: string }>(
    `${vendorUrl}/api/v1/products`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization },
      body: JSON.stringify({
        name: `Consistency Product ${unique}`,
        description: 'Created by the benchmark consistency check',
        priceCents: 12345,
        stock: 11,
        categoryId,
      }),
    },
  );
  const createWriteMs = performance.now() - createStarted;
  if (created.status !== 201) {
    throw new Error(`Consistency create failed: ${created.status} ${JSON.stringify(created.body)}`);
  }
  const productId = created.body.id;
  const createSeenAt = performance.now();
  await poll(async () => {
    const response = await fetchJson<{ id: number }>(
      `${customerUrl}/api/v1/products/${productId}`,
    );
    return response.status === 200 ? response.body : null;
  });
  const createMs = performance.now() - createSeenAt;

  await fetchJson(`${customerUrl}/api/v1/products/${productId}`);
  await fetchJson(`${customerUrl}/api/v1/products/${productId}`);

  const updatedName = `Consistency Product ${unique} updated`;
  const updateStarted = performance.now();
  const updated = await fetchJson(
    `${vendorUrl}/api/v1/products/${productId}`,
    {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization },
      body: JSON.stringify({ name: updatedName, priceCents: 54321 }),
    },
  );
  const updateWriteMs = performance.now() - updateStarted;
  if (updated.status !== 200) {
    throw new Error(`Consistency update failed: ${updated.status} ${JSON.stringify(updated.body)}`);
  }
  const updateSeenAt = performance.now();
  await poll(async () => {
    const response = await fetchJson<{ name: string; priceCents: number }>(
      `${customerUrl}/api/v1/products/${productId}`,
    );
    return response.status === 200 &&
      response.body.name === updatedName &&
      response.body.priceCents === 54321
      ? response.body
      : null;
  });
  const updateMs = performance.now() - updateSeenAt;

  await fetchJson(`${customerUrl}/api/v1/products/${productId}`);
  await fetchJson(`${customerUrl}/api/v1/products/${productId}`);

  const deleteStarted = performance.now();
  const deleted = await fetchJson(
    `${vendorUrl}/api/v1/products/${productId}`,
    { method: 'DELETE', headers: { authorization } },
  );
  const deleteWriteMs = performance.now() - deleteStarted;
  if (deleted.status !== 204) {
    throw new Error(`Consistency delete failed: ${deleted.status} ${JSON.stringify(deleted.body)}`);
  }
  const deleteSeenAt = performance.now();
  await poll(async () => {
    const response = await fetchJson(
      `${customerUrl}/api/v1/products/${productId}`,
    );
    return response.status === 404 ? true : null;
  });
  const deleteMs = performance.now() - deleteSeenAt;

  return {
    createMs,
    updateMs,
    deleteMs,
    createWriteMs,
    updateWriteMs,
    deleteWriteMs,
  };
}
