import {
  collectDefaultMetrics,
  Counter,
  Histogram,
  Registry,
} from 'prom-client';

export const registry = new Registry();
collectDefaultMetrics({ register: registry, prefix: 'demo_' });

export const httpRequests = new Counter({
  name: 'demo_http_requests_total',
  help: 'HTTP requests by method, route, and status',
  labelNames: ['method', 'route', 'status'],
  registers: [registry],
});

export const httpDuration = new Histogram({
  name: 'demo_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [registry],
});

export const dbQueries = new Counter({
  name: 'demo_db_queries_total',
  help: 'SQL queries sent to Postgres',
  registers: [registry],
});

export const cacheRequests = new Counter({
  name: 'demo_cache_requests_total',
  help: 'Redis cache lookups by result',
  labelNames: ['result'],
  registers: [registry],
});

export const cacheErrors = new Counter({
  name: 'demo_cache_errors_total',
  help: 'Redis operation failures by operation',
  labelNames: ['operation'],
  registers: [registry],
});

export const cacheLocalClears = new Counter({
  name: 'demo_cache_local_clears_total',
  help: 'In-process cache clears by source',
  labelNames: ['source'],
  registers: [registry],
});

export const cacheCoalesced = new Counter({
  name: 'demo_cache_coalesced_total',
  help: 'Reads that joined an in-flight load instead of querying the DB',
  registers: [registry],
});

export const outboxEvents = new Counter({
  name: 'demo_outbox_events_total',
  help: 'Outbox invalidation events by status',
  labelNames: ['status'],
  registers: [registry],
});

export function metricsText(): Promise<string> {
  return registry.metrics();
}
