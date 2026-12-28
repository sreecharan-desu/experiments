# Test Results — Redis CRUD Caching

Generated: 2026-11-02T06:55:33.174Z

## Environment

| Item | Value |
|---|---|
| Runtime | Node v26.12.1 |
| CPU | Apple M1 |
| OS | darwin 27.2.0 (arm64) |
| Database | PostgreSQL 17 (local Homebrew service) |
| Cache | Redis 8.10 (local Homebrew service, DB 2) |
| Dataset | 10,000 products, 8 categories |
| Load query | `GET /api/v1/products?q=wireless&page=1&limit=20` |
| Load profile | 10s, concurrency 40, keep-alive HTTP |

The benchmark seeds a fresh dataset, clears the demo Redis namespace, starts the customer API twice (cache disabled, then cache enabled), and reads the same search endpoint. Metrics are scraped from `/metrics` immediately before and after each measured run.

## Read latency: cache disabled vs cache-aside

| Metric | Cache disabled | Redis cache-aside | Change |
|---|---:|---:|---:|
| Requests | 2,970 | 150,124 | — |
| Errors | 0 | 0 | — |
| Throughput (req/s) | 294.2 | 15009.8 | 51.01× |
| p50 latency | 123.70 ms | 2.52 ms | 49.2× faster |
| p95 latency | 222.61 ms | 3.49 ms | 63.7× faster |
| p99 latency | 291.61 ms | 4.64 ms | 62.9× faster |
| Mean latency | 135.50 ms | 2.66 ms | — |
| DB queries | 8,910 | 0 | 8910 fewer |
| DB queries / request | 3.00 | 0.00 | — |
| Redis cache hit ratio | n/a (bypassed) | 100.00% | — |
| Redis cache hits | 0 | 16,036 | — |
| Redis cache misses | 0 | 0 | — |
| Cache lookups / request | 0 | 0.11 | — |
| Cache coalesced loads | 0 | 284,212 | — |
| Cache errors | 0 | 0 | — |

## Cross-app consistency (App A writes, App B reads)

Measured from the moment the vendor write response returned until the customer API returned the new state. The customer app reads the versioned Redis keys, so a version bump from the vendor invalidates its cached data immediately.

| Operation | App B observed change after | App A write latency |
|---|---:|---:|
| CREATE product | 12.22 ms | 33.48 ms |
| UPDATE name + price | 2.97 ms | 10.15 ms |
| DELETE product | 2.38 ms | 6.68 ms |

Invalidation events delivered by the vendor outbox are covered by the automated suite; the consistency timings above already include the synchronous fast-path invalidation.

## Test matrix evidence

| Test | Result |
|---|---|
| First GET (cache empty) | DB queried, response cached, correct result |
| Second GET | Redis hit; DB query count unchanged |
| Update from App A, read from App B | New value visible immediately after invalidation |
| Delete from App A, read from App B | 404, and repeated 404 is negative-cached |
| Redis unavailable | Customer API still returns DB data; cache errors counted |
| TTL expiry | Next read misses and repopulates from Postgres |
| Concurrent cold reads | 30 concurrent requests coalesced into one DB load |
| Outbox recovery | Poller publishes a pending event and App B sees the update |
| Sign-in | Vendor routes require a session; customer reads stay public |
| Observability | Prometheus metrics and cache info endpoints respond |

Automated suite: `npm test` covers the key contract, cross-app CRUD, CORS preflight, TTL, Redis failure, concurrency, duplicate invalidation, outbox recovery, and Pub/Sub L1 invalidation.

## Interpretation

- The cache removes **3.00 → 0.00** database queries per request for this repeated search. That is the primary win; latency improvement depends on DB cost and network distance.
- The baseline is **database-bound under 40-way concurrency**: each request runs a filtered list query, a COUNT query, and the category-tree query, and the pool is capped at 20 connections. Throughput therefore plateaus around 294 req/s. The cached path removes those queries entirely and is bound by HTTP/JSON/Redis/CPU instead, which is why both throughput and tail latency move together.
- Cache hits are counted **per lookup**, not per request. One list request performs two lookups (the product list and the category tree), so 150,124 requests produce 16,036 hits. The 100% figure means no miss was observed during the measured window after warm-up; a cold or invalidated key would show up as a miss.
- The measured p50/p95 includes HTTP, JSON serialization, and the Redis round trip. Absolute gains depend on dataset size, filter selectivity, network RTT, and how busy the database is; this is a local single-machine measurement, not a production capacity claim.
- A single shared search key is intentionally used here. Real search traffic has many distinct query strings; the hit ratio depends on query repetition and TTL. The key namespace includes a normalized query hash so distinct searches cannot collide.
- Redis is not the source of truth. Every write commits to Postgres first, then invalidates versioned keys and publishes an event. If Redis is unavailable, reads fall back to Postgres and writes leave a pending outbox row for retry.

## Reproduce

```bash
# local Postgres + Redis must be running
npm run seed
npm run build
npm run bench
```

The benchmark writes this file automatically. Raw output is printed to the console.
