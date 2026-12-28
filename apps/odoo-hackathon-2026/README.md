# TransitOps

[![CI](https://github.com/sreecharan-desu/odoo-hackathon-2026/actions/workflows/ci.yml/badge.svg)](https://github.com/sreecharan-desu/odoo-hackathon-2026/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

TransitOps is an operations desk for fleet registry, driver compliance, trip dispatch, maintenance, fuel, and cost reporting. Assignment rules are enforced in the API: a vehicle or driver already on a trip cannot be double-booked, cargo cannot exceed vehicle capacity, expired or suspended drivers cannot be assigned, and vehicles in the shop leave the dispatch pool.

## Production URLs

| Surface | URL | Checked 25 Dec 2026 |
|---|---|---|
| Web | [https://transitops-beta.vercel.app](https://transitops-beta.vercel.app) | HTTP 200. This is the GitHub homepage. |
| API | [https://transitops-api-five.vercel.app](https://transitops-api-five.vercel.app) | `GET /api/health` returns `{"status":"ok","service":"transitops-api"}`. Interactive docs: [https://transitops-api-five.vercel.app/docs](https://transitops-api-five.vercel.app/docs). |
| API health | [https://transitops-api-five.vercel.app/api/health](https://transitops-api-five.vercel.app/api/health) | Use this path. `GET /health` on the API host returns 404. |

The production SPA already calls the API origin above. `/api/health` on the **web** host is rewritten to `index.html`; that path is not the API.

The API host has a working Postgres database: seeded demo login succeeds and `GET /api/vehicles` returns records. This repository does not create or store that connection string.

## What it does

Four roles (`fleet_manager`, `driver`, `safety_officer`, `financial_analyst`) receive role-scoped screens and API permissions. Public registration, when enabled on a hosted API, always creates a `driver` account.

## Architecture

```
apps/api/   FastAPI + SQLAlchemy 2 + Alembic (controllers → services → models)
apps/web/   React 19 + TypeScript + Vite SPA
docs/       architecture, demo walkthrough, stack notes
k8s/        optional Kubernetes manifests (skaffold.yaml)
```

Postgres 16 is the datastore. JWT bearer tokens (HS256, 12 h) authenticate requests. Errors share one JSON shape: `{"detail", "error", "code"}`. List endpoints are paginated with `limit` (1–100) and `offset`. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Local walkthrough: [docs/DEMO.md](docs/DEMO.md).

## Run locally

With Docker Compose:

```bash
cp .env.example .env     # set SECRET_KEY to a long random value for anything non-local
docker compose up --build
# app http://localhost:8080 · API docs http://localhost:8080/docs
```

Busy ports: set `WEB_PORT`, `POSTGRES_PORT`, or `BACKEND_PORT` first.

Without Docker for the apps (Postgres still required, `make dev-db`):

```bash
cd apps/api && pip install -r requirements-dev.txt && uvicorn app.main:app --reload
cd apps/web && npm ci && npm run dev
```

Local Vite talks to `http://localhost:8000` unless `VITE_API_URL` is set. To exercise the in-browser demo workspace locally:

```bash
cd apps/web && VITE_DEMO_MODE=true npm run dev
```

## API example

```bash
TOKEN=$(curl -s localhost:8000/api/auth/login -H 'content-type: application/json' \
  -d '{"email":"<user email>","password":"<password>"}' | jq -r .access_token)
curl -s localhost:8000/api/vehicles?limit=10 -H "authorization: Bearer $TOKEN"
```

Trip lifecycle: `POST /api/trips` (Draft) → `/dispatch` → `/complete` (or `/cancel`). Full route list in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); interactive docs at `/docs`.

## Tests and lint

The API suite runs offline against a temporary SQLite database; no Postgres or network is needed.

```bash
cd apps/api && pip install -r requirements-dev.txt
ruff check .
pytest -q

cd apps/web && npm ci
npm run lint
npm run build     # tsc -b + vite build
```

CI (`.github/workflows/ci.yml`) runs the same commands on pull requests and `main`. On 25 Dec 2026 the GitHub Actions jobs for [PR #75](https://github.com/sreecharan-desu/odoo-hackathon-2026/pull/75) did not start: the annotation was that recent account payments had failed or the spending limit needed to be increased. The same commands were run locally on that branch:

- `apps/web`: `npm run lint` finished with 0 errors and 7 existing warnings; `npm run build` succeeded.
- `apps/api`: `ruff check .` passed; `pytest -q` reported 26 passed.

## Deploy the web app on Vercel

Production web: [https://transitops-beta.vercel.app](https://transitops-beta.vercel.app)  
Production API: [https://transitops-api-five.vercel.app](https://transitops-api-five.vercel.app)

The React SPA in `apps/web` is the Vercel web project. The live API is a separate Vercel project. The SPA does not need Postgres. The API does, and the current API deploy already has a database.

### API hosting

The API depends on PostgreSQL, SQLAlchemy, Alembic migrations, and document storage. The production API currently runs at [https://transitops-api-five.vercel.app](https://transitops-api-five.vercel.app). Compose, a VM, or another process host remains available for local and cluster deploys. Do not commit `DATABASE_URL`, `SECRET_KEY`, or other secrets.

### Exact Vercel settings

Use **one** of the two project layouts below.

**Recommended — root directory `apps/web`**

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | `apps/web` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js Version | 20.x |

SPA routes are rewritten by `apps/web/vercel.json`.

**Alternative — repository root**

Leave Root Directory empty (or `.`). The root `vercel.json` installs and builds `apps/web` and writes `apps/web/dist`.

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | *(empty)* |
| Install Command | `npm ci --prefix apps/web` |
| Build Command | `npm run build --prefix apps/web` |
| Output Directory | `apps/web/dist` |
| Node.js Version | 20.x |

### Environment variables

| Name | Where | Required | Purpose |
|---|---|---|---|
| `VITE_API_URL` | Vercel web project | Yes for the production desk | Public origin of the hosted API: `https://transitops-api-five.vercel.app`. No trailing slash. Baked in at build time. |
| `VITE_DEMO_MODE` | Vercel web project | No | Set to `true` only if you need the demo workspace while `VITE_API_URL` is also set. |

Production should set `VITE_API_URL=https://transitops-api-five.vercel.app` and rebuild. If `VITE_API_URL` is unset on a production build, the UI starts in **demo mode**: sample fleet data lives in the browser session, sign-in uses the demo accounts below, and a banner states that records are not written to a shared database. That is enough to review navigation, empty states, and the main desks. It is not a substitute for the hosted API.

On the API host set:

| Name | Purpose |
|---|---|
| `DATABASE_URL` | SQLAlchemy URL for PostgreSQL, for example `postgresql+psycopg://USER:PASSWORD@HOST:5432/DB` |
| `SECRET_KEY` | Long random value used to sign JWTs |
| `CORS_ORIGINS` | JSON list of allowed browser origins, including `https://transitops-beta.vercel.app` |

Do not commit secret values. `.env` is gitignored; `.env.example` contains placeholders only.

### Demo accounts (demo mode, or a freshly seeded API)

Password for every account: `Password123!`

| Role | Email |
|---|---|
| Fleet Manager | `fleet@example.com` |
| Driver | `driver@example.com` |
| Safety Officer | `safety@example.com` |
| Financial Analyst | `finance@example.com` |

## Other deployment options

- **Compose / Kubernetes:** `docker-compose.yml`, `k8s/`, `skaffold.yaml`. The API container applies schema setup and seeds demo data only if the database is empty.
- Set `SECRET_KEY`, `DATABASE_URL`, and `CORS_ORIGINS` for any real deployment. The API also runs `create_all` on startup, which is meant for demos; use migrations in production.

## License

MIT — see [LICENSE](LICENSE).
