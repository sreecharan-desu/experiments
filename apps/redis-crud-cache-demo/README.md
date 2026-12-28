# Redis Cache-Aside CRUD Demo

A production-style NestJS + TypeScript + Fastify implementation of the Redis caching assignment.

Two separately deployed services share one PostgreSQL database and one Redis instance:

| Service | Port | Role |
|---|---:|---|
| Vendor/Admin API | 3001 | Full product/category CRUD. Owns the invalidation outbox poller. Requires a signed-in session. |
| Customer API | 3002 | Read-only catalog. Demonstrates cross-app cache coherence. |
| Web UI | 3000 | Storefront + vendor console for the demo. Served by a zero-dependency static server. |

Postgres is the source of truth. Reads use cache-aside (`Redis → Postgres`). Writes commit the row change and an outbox event in one transaction, then bump a Redis version counter. A background poller retries any invalidation that fails.

No Docker is used for the application. The assignment does not require it, so the demo runs against local Postgres and Redis services. GitHub Actions uses service containers for CI only.

## Results at a glance

Measured with 10,000 products, 10 s of keep-alive load, 40 concurrent clients, on one Apple M1 machine (Node 26.12.1, PostgreSQL 17, Redis 8.10). Full report: [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md).

| Metric | Cache disabled | Redis cache-aside |
|---|---:|---:|
| Requests completed | 2,970 | 150,124 |
| Throughput | 294.2 req/s | 15,009.8 req/s |
| p50 latency | 123.70 ms | 2.52 ms |
| p95 latency | 222.61 ms | 3.49 ms |
| DB queries | 8,910 | 0 |
| DB queries / request | 3.00 | 0.00 |

Cross-app visibility after a write (vendor write returns → customer read observes it): **create 12.22 ms, update 2.97 ms, delete 2.38 ms**.

These are local single-machine numbers, not a production capacity claim. The baseline is database-bound under 40-way concurrency; single-flight batches hot reads, so Redis lookups are far fewer than requests.

## Stack

- NestJS 11 with the Fastify adapter
- TypeScript 5, CommonJS build, strict mode with unused locals/parameters enabled
- PostgreSQL 17 via TypeORM, with tracked SQL migrations
- Redis 8 via ioredis
- `class-validator` DTO validation
- `prom-client` metrics
- Helmet, CORS allow-listing, body limits, optional rate limiting
- Zero-dependency web UI (`frontend/`) served by Node's built-in HTTP server
- Jest 29 + ts-jest for unit and cross-app end-to-end tests
- GitHub Actions CI with Postgres and Redis service containers

## Prerequisites

- Node.js 20+
- PostgreSQL 17 running locally
- Redis 7+ running locally (benchmarked on Redis 8.10)

With Homebrew on macOS:

```bash
brew services start postgresql@17
brew services start redis

createdb redis_crud_demo
createdb redis_crud_demo_test   # used by the Jest suite
```

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` if your Postgres user, password, ports, or Redis database differ. The example assumes the current macOS user with trust authentication, database `redis_crud_demo`, and Redis DB 2.

Create the schema and seed data:

```bash
npm run db:reset   # only needed for an existing/old database
npm run seed       # runs migrations, then inserts 8 categories and 24 products
```

`npm run seed` runs the tracked migrations first, so a fresh database needs only `createdb` and `npm run seed`. Runtime schema synchronization is disabled (`DB_SYNCHRONIZE` is not used); migrations are the source of truth.

The demo seed is intentionally small: 24 products across 8 categories. Override it when you need a larger local dataset:

```bash
SEED_PRODUCTS=100 npm run seed
```

The benchmark uses its own dataset (`BENCH_PRODUCTS`, 10,000 by default), so the performance results below do not depend on the demo seed size.

Build and start all three services:

```bash
npm start
```

This builds the project and starts the vendor API, customer API, and web UI together with prefixed logs. Use `npm run start:vendor` and `npm run start:customer` if you want to run the APIs separately.

Open the demo UI at **http://127.0.0.1:3000**. Browsing is public. Updating products asks you to sign in:

- **Sign in** — username `vendor`, password `catalog-demo`. The account is created by `npm run seed`.
- **Storefront** — product photos, search, category filter, product detail, and pagination.
- **Vendor console** — edit a product’s name, price, stock, and photo. Each save updates Postgres and clears the shared cache.
- **Settings** — API base URLs, stored in this browser only.

Swagger remains available at http://127.0.0.1:3001/api/docs (vendor) and http://127.0.0.1:3002/api/docs (customer).

Development mode with hot reload:

```bash
npm run dev
```

This starts both APIs with `nodemon` and the web UI with `concurrently`, and restarts the APIs when files in `src/` change. For a single app:

```bash
npm run dev:vendor
npm run dev:customer
npm run web
```


## Authentication

Vendor writes require a signed-in session. `npm run seed` creates one demo account in Postgres:

```text
username: vendor
password: catalog-demo
```

The password is public on purpose so the local demo opens immediately. Replace that user before using this anywhere else. Customer reads stay public.

Sign in, then send the token as a bearer header:

```bash
TOKEN=$(curl -s -X POST http://127.0.0.1:3001/api/v1/auth/login \
  -H 'content-type: application/json' \
  -d '{"username":"vendor","password":"catalog-demo"}' | jq -r .token)

curl -s http://127.0.0.1:3001/api/v1/categories \
  -H "authorization: Bearer $TOKEN"
```

## Endpoints

### Vendor/Admin API — port 3001

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/products` | Create a product |
| `GET` | `/api/v1/products` | List/filter products: `categoryId`, `q`, `page`, `limit` |
| `GET` | `/api/v1/products/:id` | Product detail with composed category |
| `PATCH` | `/api/v1/products/:id` | Partial update |
| `DELETE` | `/api/v1/products/:id` | Delete, returns `204` |
| `POST` | `/api/v1/categories` | Create a category |
| `GET` | `/api/v1/categories` | List categories |
| `GET` | `/api/v1/categories/:id` | Category detail |
| `PATCH` | `/api/v1/categories/:id` | Rename/slug update |
| `DELETE` | `/api/v1/categories/:id` | Delete the category and all of its products, returns `204` |
| `GET` | `/metrics` | Prometheus metrics |
| `GET` | `/api/v1/cache/info` | Cache configuration and in-flight load count |

### Customer API — port 3002

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/products` | List/filter products |
| `GET` | `/api/v1/products/:id` | Product detail, `404` when absent |
| `GET` | `/api/v1/categories` | List categories |
| `GET` | `/api/v1/categories/:id` | Category detail |
| `GET` | `/metrics` | Prometheus metrics |
| `GET` | `/api/v1/cache/info` | Cache configuration and in-flight load count |

## Demo walkthrough

The examples use `jq`; plain `curl` works too. Vendor writes use `$TOKEN` from the sign-in request above.

### 1. Cache-aside read

```bash
curl -s 'http://127.0.0.1:3002/api/v1/products?limit=1' | jq '.items[0].id'

curl -s http://127.0.0.1:3002/api/v1/products/2 > /dev/null
curl -s http://127.0.0.1:3002/api/v1/products/2 > /dev/null

curl -s http://127.0.0.1:3002/metrics | grep demo_db_queries_total
```

Calling the same product repeatedly leaves `demo_db_queries_total` unchanged after the first miss.

### 2. Cross-app update visibility

```bash
curl -s -X PATCH http://127.0.0.1:3001/api/v1/products/2 \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"name":"Renamed by vendor","priceCents":59900}' | jq

curl -s http://127.0.0.1:3002/api/v1/products/2 | jq '{name,priceCents}'
```

The vendor app commits, bumps the product version, and the customer app sees the new value on its next read.

### 3. Delete and negative cache

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE \
  -H "authorization: Bearer $TOKEN" \
  http://127.0.0.1:3001/api/v1/products/2

curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3002/api/v1/products/2   # 404
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3002/api/v1/products/2   # 404, cached as null
```

The second 404 is served from the short-lived negative cache.

Deleting a category removes its products in the same transaction:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE \
  -H "authorization: Bearer $TOKEN" \
  http://127.0.0.1:3001/api/v1/categories/3

curl -s 'http://127.0.0.1:3002/api/v1/products?categoryId=3' | jq '.total'   # 0
```

Both the `categories` and `products` scopes are invalidated, so neither app serves the old tree or product rows.

### 4. List and search invalidation

```bash
curl -s 'http://127.0.0.1:3002/api/v1/products?q=wireless&limit=2' | jq '.items[].name'

curl -s -X PATCH http://127.0.0.1:3001/api/v1/products/11 \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"name":"Wireless Headphones 11 FRESH"}' > /dev/null

curl -s 'http://127.0.0.1:3002/api/v1/products?q=wireless&limit=2' | jq '.items[].name'
```

The product version changed, so the old list key is unreachable and the next request repopulates it.

### 5. Category rename recomposition

Product responses do not embed the category name in the cached product row. They compose it from the versioned category-tree cache at read time.

```bash
curl -s http://127.0.0.1:3002/api/v1/products/9 | jq '.category.name'

curl -s -X PATCH http://127.0.0.1:3001/api/v1/categories/1 \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"name":"Electronics & Gadgets"}' > /dev/null

curl -s http://127.0.0.1:3002/api/v1/products/9 | jq '.category.name'
```

### 6. Inspect the cache and outbox

```bash
redis-cli -n 2 --scan --pattern 'demo:*' | sort

psql -d redis_crud_demo -c \
  'SELECT id, scope, attempts, published_at IS NOT NULL AS published FROM cache_outbox ORDER BY id;'
```

## How the caching works

```text
Read
  Redis versioned key (TTL) -> Postgres
  ↓ miss
  load from Postgres, populate Redis
  ↓ Redis error
  fall back to Postgres and count demo_cache_errors_total

Write
  BEGIN
    change product/category
    INSERT cache_outbox (same transaction)
  COMMIT
  immediate invalidation:
    bump version counter (Redis EVAL)
    mark outbox row published
  ↓ failure
  vendor outbox poller retries every 500 ms
```

Versioned keys remove the classic stale-repopulation race: a reader that loads version 1 before the writer commits writes its result to `product:v1:{id}`, but new readers already use `v2`, so the stale value is unreachable and expires by TTL.

## Configuration

All settings come from `.env` (see [`.env.example`](.env.example)).

| Variable | Default | Purpose |
|---|---|---|
| `VENDOR_PORT` | `3001` | Vendor/Admin HTTP port |
| `CUSTOMER_PORT` | `3002` | Customer HTTP port |
| `WEB_PORT` | `3000` | Demo web UI port |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | localhost / 5432 / current user / empty / `redis_crud_demo` | Postgres connection |
| `DB_SSL` | `false` | Enable TLS to Postgres |
| `DB_POOL_MAX` | `20` | Connection pool size |
| `DB_MIGRATIONS_RUN` | `false` | Run tracked migrations on boot |
| `DB_LOG_SQL` | `false` | Log SQL (query counts are always collected) |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` / `REDIS_DB` | localhost / 6379 / empty / `2` | Redis connection |
| `REDIS_TLS` | `false` | Enable TLS to Redis |
| `REDIS_KEY_PREFIX` | `demo` | Prefix for every key |
| `CACHE_ENABLED` | `true` | Master switch |
| `SINGLE_FLIGHT_ENABLED` | `true` | Coalesce concurrent loads in one process |
| `LOCAL_CACHE_ENABLED` | `true` | Optional per-process L1 cache, cleared by Redis Pub/Sub |
| `LOCAL_CACHE_TTL_MS` | `2000` | L1 entry lifetime |
| `PRODUCT_CACHE_TTL_SECONDS` | `300` | Product detail TTL |
| `PRODUCT_LIST_CACHE_TTL_SECONDS` | `120` | Unfiltered/category list TTL |
| `PRODUCT_SEARCH_CACHE_TTL_SECONDS` | `60` | Text-search list TTL |
| `CATEGORY_CACHE_TTL_SECONDS` | `1800` | Category-tree TTL |
| `NEGATIVE_CACHE_TTL_SECONDS` | `30` | TTL for cached `null` results |
| `OUTBOX_WORKER_ENABLED` | `true` | Poller; the customer app force-disables it |
| `OUTBOX_POLL_INTERVAL_MS` | `500` | Retry interval |
| `SEED_PRODUCTS` | `24` | Products inserted by `npm run seed` |
| `SEED_RESET` | `true` | Clear catalog tables before demo seeding |
| `CORS_ORIGINS` | `*` | Comma-separated allow-list, or `*` in development only |
| `RATE_LIMIT_ENABLED` | `true` | Enable per-IP rate limiting |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | `300` / `60000` | Rate limit settings |
| `BODY_LIMIT_BYTES` | `1048576` | Maximum request body size |
| `TRUST_PROXY` | `false` | Trust `X-Forwarded-*` headers |
| `LOG_LEVEL` | `info` | Fastify/Nest log level |

The customer app always sets `OUTBOX_WORKER_ENABLED=false` so only the vendor app owns delivery.

## Tests

```bash
npm run typecheck
npm test
npm run build
```

The Jest suite resets a real test database, starts real vendor and customer apps against `redis_crud_demo_test` and Redis DB 3, runs tracked migrations, and flushes the test Redis DB before each case.

Coverage (22 tests in 4 suites):

- Cache key contract and query normalization/hashing
- Config validation
- First read hits Postgres, second read is a Redis hit with no additional DB query
- Update in App A visible in App B
- Delete returns 404 and repeated 404s are negative-cached
- Category delete removes its products and invalidates both scopes
- List/search invalidation after a product update
- Category rename recomposition
- TTL expiry repopulates from Postgres
- Redis unavailable → Postgres fallback with counted cache errors
- 30 concurrent cold reads coalesced into one DB load
- Pending outbox event recovered by the poller
- Duplicate invalidation events handled idempotently
- L1 cache cleared after a cross-app write
- Session sign-in on vendor routes, with public customer reads
- CORS preflight for every vendor write method
- Prometheus metrics and cache info
- Outbox recovery after a direct database update

## Benchmark

```bash
npm run bench
```

The benchmark:

1. Seeds a fresh 10,000-product dataset and clears the demo Redis namespace.
2. Starts the customer API with caching disabled and measures the search endpoint.
3. Restarts it with cache-aside enabled and measures the same endpoint.
4. Starts both apps and measures cross-app visibility for create, update, and delete.
5. Rewrites [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md).

To re-measure cross-app consistency against already-running apps:

```bash
npm run demo:consistency
```

Useful overrides: `BENCH_DURATION_MS`, `BENCH_CONCURRENCY`, `BENCH_PRODUCTS`.

## Project structure

```text
src/
  shared/
    app.ts              Fastify/Nest bootstrap, helmet, CORS, rate limit, metrics hook
    config.ts           Typed, validated configuration
    shared.module.ts    Shared wiring
    auth/               Session service, guard, DTOs, password hashing, demo account
    cache/              Versioned key contract and cache-aside wrapper
    catalog/            Read/write logic, DTOs, view models
    database/           DataSource, entities, migrations/
    observability/      Prometheus metrics and cache info controller
    outbox/             Durable invalidation fast path and poller
  vendor/               CRUD controllers and entrypoint (:3001)
  customer/             Read controllers and entrypoint (:3002)
frontend/
  index.html            Storefront + vendor console markup
  css/styles.css        Monochrome responsive design
  js/app.js             API client, rendering, dialogs, cache probes
  images/               Product illustrations
scripts/
  seed.ts             Schema migration + demo catalog seed (24 products)
  seed-lib.ts         Seed data and demo account helpers
  reset-db.ts         Destructive local schema reset
  benchmark.ts        Automated latency/DB-query/consistency benchmark
  bench-lib.ts        Benchmark helpers
  consistency.ts      Standalone cross-app visibility check
  start.js            Runs vendor, customer, and web with prefixed logs
  web.js              Dependency-free static server for frontend/
test/
  unit/               Key and config tests
  e2e/                Cross-app, resilience, and security tests
  helpers.ts          Test app lifecycle and HTTP helpers
  setup-env.ts        Test environment defaults
docs/
  ARCHITECTURE.md     Diagrams, key/TTL table, CRUD matrix, limitations, recovery
  TEST_RESULTS.md     Generated benchmark report
  caching-flow.md     Mermaid read/write, version, and recovery diagrams
.github/workflows/
  ci.yml              Typecheck, tests and build on Postgres + Redis
```

## Deliverables map

| Assignment deliverable | Location |
|---|---|
| Code / PR | This repository; `git log` for history |
| Architecture diagram | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Cache flow diagrams | [`docs/caching-flow.md`](docs/caching-flow.md) |
| Redis key and TTL table | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#redis-key-and-ttl-table) |
| CRUD invalidation matrix | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#crud-invalidation-matrix) |
| Test results, latency and DB query comparison | [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md) |
| Consistency limitations and recovery | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#consistency-model-and-limitations) |
| Test suite | `test/`, run with `npm test` |
| CI | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |

## Known limitations

- Global version counters invalidate every product and list key on any product write. This is simple and correct; a write-heavy catalog would scope versions per category or product.
- Single-flight is per process.
- Pub/Sub clears the optional L1 cache; a process that is offline during a publish misses it, but L1 expires within 2 seconds.
- Absent ids are negatively cached for only 30 seconds.
- The outbox poller is intended to run in one replica, although `SKIP LOCKED` makes several safe.
- No user-level authentication, tenant scoping, or rate-limit exemptions are implemented.
- TTL is the final safety net if an invalidation is lost.
- `/metrics` is unauthenticated for demo convenience.
