# Architecture

## Components

```mermaid
flowchart LR
  subgraph V["Vendor/Admin API :3001"]
    VC[Controllers + session guard]
    VS[CatalogService commands]
    VO[OutboxService]
  end

  subgraph C["Customer API :3002"]
    CC[Read controllers]
    CS[CatalogService queries]
    CL[L1 cache, 2 s]
  end

  subgraph W["Web UI :3000"]
    UI[Login-first storefront + vendor console]
  end

  subgraph DB["PostgreSQL 17 — source of truth"]
    P[(products)]
    CAT[(categories)]
    U[(users + sessions)]
    O[(cache_outbox)]
  end

  subgraph R["Redis 8 — shared cache + notifications"]
    K["versioned cache keys + 2 version counters"]
    S["Pub/Sub channel demo:cache-invalidation"]
  end

  VC --> VS
  VS -->|transaction| P
  VS -->|transaction| CAT
  VS -->|transaction| O
  VS --> VO
  VO -->|bump version| K
  VO -->|publish| S
  VO -->|poll pending| O
  CC --> CS
  CS --> CL
  CL --> K
  CS --> P
  CS --> CAT
  S -. "clear L1" .-> CL
  UI -->|reads| CC
  UI -->|writes| VC
```

Both apps import the same `CatalogService`, `CacheService`, and `OutboxService` from `src/shared`. The Redis key contract lives in `src/shared/cache.keys.ts`, so the two apps cannot drift.

## Read path (cache-aside)

```text
GET /api/v1/products/:id
  -> MGET demo:version:products, demo:version:categories   (one round trip)
  -> key = demo:product:v{productsVersion}:{id}
  -> L1 (per process, 2 s) -> Redis GET
  -> miss:
       SELECT product FROM products WHERE id = ?
       cache the row with EX 300 (or null for 30 seconds)
  -> compose category from demo:categories:v{categoriesVersion}
  -> return { product, category }
```

Lists use the same pattern. The list key includes the product version, a category id or `all`, a short hash of the normalized query, page, and limit:

```text
demo:list:v{productsVersion}:cat:{categoryId|all}:q:{hash|all}:p:{page}:l:{limit}
```

The version counters are global to a scope, not per product or per query. Any product write changes the product version, so every product and list key becomes unreachable at once. Old keys expire through their TTL.

## Write path (database first, then invalidate)

```text
PATCH /api/v1/products/:id
  BEGIN
    SELECT ... FOR UPDATE
    UPDATE products SET ...
    INSERT INTO cache_outbox (scope = 'products')
  COMMIT
  OutboxService.deliverSafely(event):
    Redis EVAL: version = 2 if missing else INCR; EXPIRE 7 days
    mark cache_outbox.published_at = now()
  -> if Redis is down, the row stays pending and the vendor poller retries it
```

Category writes use `scope = 'categories'` and bump only the category version. A category rename therefore does not invalidate product rows; the next product read composes the fresh category from the versioned category tree.

Deleting a category removes every product that references it in the same transaction, then enqueues both the `categories` and `products` scopes. The category tree and every product/list key become unreachable together.

## Why version counters instead of only DEL

A cache-aside read can race with a write:

1. Reader reads version 1 and queries Postgres before the writer commits.
2. Writer commits and invalidates.
3. Reader writes the old value after the invalidation.

If the writer only does `DEL product:{id}`, step 3 resurrects stale data. With a version counter, the reader's key is `product:v1:{id}` while the writer moves new readers to `v2`. The reader's late write lands on an unreachable key and expires by TTL. This is the same stale-repopulation protection used by larger caching systems, expressed in a few lines of Lua.

## Negative cache

A missing product is cached as JSON `null` for `NEGATIVE_CACHE_TTL_SECONDS` (default 30 s). This protects Postgres from repeated 404s for deleted or unknown ids without caching them for long. A product create or update bumps the product version, so a newly created id is visible immediately even if an old negative entry exists under the previous version.

## Redis key and TTL table

All keys use the configurable `REDIS_KEY_PREFIX` (default `demo`).

| Key pattern | Purpose | TTL | Written by |
|---|---|---:|---|
| `demo:product:v{productsVersion}:{id}` | Product detail row (category name is composed at read time) | 300 s, or 30 s for `null` | Read path |
| `demo:list:v{productsVersion}:cat:{id\|all}:q:{hash\|all}:p:{page}:l:{limit}` | Product list/search page | 120 s (60 s when `q` is present) | Read path |
| `demo:categories:v{categoriesVersion}` | Full category tree used to compose product responses | 1,800 s | Read path |
| `demo:version:products` | Global product/list version counter | 7 days, refreshed on bump | Invalidation |
| `demo:version:categories` | Category-tree version counter | 7 days, refreshed on bump | Invalidation |

TTL choices are deliberate starting points:

- Product details change more often than category trees, so 5 minutes.
- List and search pages are larger and more sensitive to writes, so 2 and 1 minutes.
- Category trees are stable, so 30 minutes.
- Version counters outlive every key they govern. Seven days is a safe upper bound and is refreshed on every bump.

## CRUD invalidation matrix

Legend: **DB** = Postgres transaction, **OB** = outbox row in the same transaction, **V** = version bump, **SET** = cache write, **POLL** = background retry.

| Operation | DB write | OB | Product cache | List cache | Category cache | Outbox |
|---|---|---|---|---|---|---|
| Product CREATE | INSERT | yes, scope `products` | `V products` (new version) | invalidated by version | unchanged | fast path + poll |
| Product UPDATE | UPDATE with row lock | yes, scope `products` | `V products` | invalidated by version | unchanged | fast path + poll |
| Product DELETE | DELETE with row lock | yes, scope `products` | `V products`; negative cache on miss | invalidated by version | unchanged | fast path + poll |
| Category CREATE | INSERT | yes, scope `categories` | unchanged (composed at read time) | unchanged | `V categories` | fast path + poll |
| Category UPDATE | UPDATE with row lock | yes, scope `categories` | unchanged | unchanged | `V categories` | fast path + poll |
| Category DELETE | DELETE category + its products with row lock | yes, scopes `categories` and `products` | `V products` | invalidated by version | `V categories` | fast path + poll |
| Product READ miss | SELECT | no | `SET 300 s` or `SET 30 s` for null | `SET 120/60 s` | may `SET 1800 s` | no |
| Product READ hit | none | no | — | — | — | no |

Product rows deliberately store `categoryId` rather than an embedded category name. The response composes the category from the versioned category-tree cache, so a category rename never requires a scan of product keys.

## Consistency model and limitations

**Notification layer**

- Redis Pub/Sub clears the optional in-process L1 cache after a write. A process that is offline during the publish misses the message, but its L1 entry expires within 2 seconds and its Redis keys are versioned.


**Guaranteed**

- Postgres is always the source of truth. Cache entries are written only after a successful database read, and writes commit to Postgres first.
- After a successful write and version bump, a different process using the same Redis sees the new value on its next read.
- The classic slow-reader race is handled by versioned keys.
- A Redis failure does not break reads or writes. Reads fall back to Postgres; writes leave an outbox row and retry invalidation.
- Cache can be disabled with `CACHE_ENABLED=false` without changing application code. Single-flight is also disabled in that mode so the baseline is a true no-cache run.

**Deliberately not guaranteed**

- **Invalidation scope is global per scope.** Any product write bumps the product version and invalidates every product and list key. This keeps the code small and correct; a write-heavy catalog would scope versions per category or per product.
- **Negative cache is short-lived but present.** A deleted id may be cached as `null` for up to 30 seconds under an old version, and is bypassed as soon as the version changes.
- **Single-flight is per process.** Concurrent reads in one customer process coalesce to one database load. Two replicas can each load the same cold key.
- **The outbox poller is intended to run in one replica.** `FOR UPDATE SKIP LOCKED` is used, so running it in several replicas is safe, but duplicate notifications are possible.
- **TTL is the final safety net.** If an invalidation is lost, stale data remains until the key expires.
- **One shared vendor account.** Vendor writes require a username and password. Sessions live in Postgres and the client sends `Authorization: Bearer`. Customer reads stay public. The seeded demo account is `vendor` / `catalog-demo`. There is no per-user authorization, tenant scoping, or rate-limit bypass for trusted clients beyond configuration.

## Failure and recovery runbook

| Failure | Behavior | Recovery |
|---|---|---|
| Redis down on read | `CacheService` catches the error, counts `demo_cache_errors_total`, reads Postgres | Redis reconnects automatically; next read repopulates |
| Redis down on write | Postgres commit succeeds; invalidation is retried by the outbox poller; API returns success | Vendor poller retries every 500 ms once Redis is reachable |
| Vendor process crashes after commit | Outbox row is durable | Restart vendor app; poller picks it up |
| Cache bug during incident | Disable cache without touching the DB | Set `CACHE_ENABLED=false` and restart |
| Need to rebuild all cache state | Version counters can be cleared | Clear `demo:*` keys and restart; data comes from Postgres |
| Pending outbox backlog | Inspect `cache_outbox WHERE published_at IS NULL` | Fix Redis, restart vendor, or call `OutboxService.poll()` |
| Schema drift | Migrations are tracked in `schema_migrations` | Run `npm run migration:run` (or `npm run db:reset` locally) |

Replay pending outbox rows:

```sql
SELECT id, scope, attempts, last_error, created_at
FROM cache_outbox
WHERE published_at IS NULL
ORDER BY id;

UPDATE cache_outbox
SET published_at = NULL, last_error = NULL
WHERE id = 123;
```

Clear the demo cache namespace (does not touch Postgres):

```bash
redis-cli -n 2 --scan --pattern 'demo:*' | xargs -r redis-cli -n 2 unlink
```

## Security notes

- No passwords, tokens, payment data, or personal data are cached. Product and category data is public catalog data.
- Vendor writes require a bearer session. Passwords are stored as scrypt hashes, and the session lookup compares a hash of the token.
- Helmet, CORS allow-listing, body size limits, and optional rate limiting are enabled in `createApp`.
- Writes are validated with `class-validator` DTOs and `whitelist: true`.
- Database queries use parameterized statements; search input is parameterized (wildcards are SQL wildcards, not injection).
- `/metrics` is unauthenticated for demo convenience. Restrict it to an internal network in production.
- Keys are global. Multi-tenant deployments should include a tenant id in every key and in the version counters.
- Use `DB_SSL=true` and `REDIS_TLS=true` when crossing a network.

## Production checklist

- Set `NODE_ENV=production`, replace the demo vendor password, and set explicit `CORS_ORIGINS`.
- Run `npm run migration:run` as a deploy step and set `DB_MIGRATIONS_RUN=false` at runtime.
- Terminate TLS at a proxy and set `TRUST_PROXY=true`.
- Scrape `/metrics`, alert on `demo_cache_errors_total` and outbox backlog.
- Keep `/metrics` off the public internet.
- Back up Postgres; Redis is a cache and can be rebuilt.
- Run one outbox worker, or rely on `SKIP LOCKED` if you run several.

## Clean architecture diagram

```mermaid
flowchart TB
  subgraph Vendor["Vendor / Admin API :3001"]
    V1[Controllers]
    V2[Catalog commands]
    V3[Outbox worker]
  end

  subgraph Customer["Customer API :3002"]
    C1[Read controllers]
    C2[Catalog queries]
    C3[L1 cache 2s]
  end

  subgraph Stores["Data stores"]
    PG[(PostgreSQL)]
    RD[(Redis)]
  end

  V1 --> V2
  V2 -->|transaction| PG
  V2 --> V3
  V3 -->|bump version| RD
  V3 -->|publish| RD
  V3 -->|poll pending| PG

  C1 --> C2
  C2 --> C3
  C3 --> RD
  C2 --> PG
```

## Database schema

```mermaid
erDiagram
  CATEGORIES {
    int id PK
    varchar name
    varchar slug UK
    timestamptz created_at
    timestamptz updated_at
  }

  PRODUCTS {
    int id PK
    varchar name
    text description
    int price_cents
    varchar currency
    int stock
    text image_url
    int category_id FK
    timestamptz created_at
    timestamptz updated_at
  }

  CACHE_OUTBOX {
    int id PK
    varchar scope
    timestamptz published_at
    int attempts
    text last_error
    timestamptz created_at
  }

  CATEGORIES ||--o{ PRODUCTS : "has many"
```

Redis is not a relational store. Its logical schema is:

```text
demo:version:products          -> integer version
demo:version:categories        -> integer version
demo:product:v{version}:{id}   -> JSON product row or null
demo:list:v{version}:...       -> JSON page
demo:categories:v{version}     -> JSON category tree
demo:cache-invalidation        -> Pub/Sub channel
```
