# student-education-api

[![ci](https://github.com/sreecharan-desu/student-education-api/actions/workflows/ci.yml/badge.svg)](https://github.com/sreecharan-desu/student-education-api/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Backend for an AP SCERT class 6–10 learning app: JWT auth, a single aggregated dashboard call, plus tasks, subjects, progress, announcements, and bookmarks.

**Live:** https://student-education-api-sreecharan-desus-projects.vercel.app · Swagger: [/api/docs](https://student-education-api-sreecharan-desus-projects.vercel.app/api/docs) · Health: [/api/v1/health](https://student-education-api-sreecharan-desus-projects.vercel.app/api/v1/health)

## Endpoints

All routes are under `/api/v1`. Everything except `/health` and `POST /auth/login` needs `Authorization: Bearer <token>`.

| Area | Paths |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Dashboard | `GET /dashboard` (aggregate), plus `/dashboard/tasks`, `/subjects`, `/continue-learning`, `/progress`, `/announcements`, `/bookmarks` |
| Announcements | `PATCH /announcements/:id/read` (id must be a UUID) |

`GET /dashboard/tasks` accepts `period` (`today|upcoming|all`), `status` (`pending|in_progress|completed|overdue`), `limit` (1-50) and `cursor`. Student identity comes from the JWT only, so one student cannot read another's data.

```bash
TOKEN=$(curl -s localhost:3000/api/v1/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"student@vidya.local","password":"<SEED_PASSWORD>"}' | jq -r .accessToken)
curl -s localhost:3000/api/v1/dashboard -H "authorization: Bearer $TOKEN"
curl -s 'localhost:3000/api/v1/dashboard/tasks?period=today&limit=5' -H "authorization: Bearer $TOKEN"
```

Interactive docs: `/api/docs` (Swagger UI).

## Architecture

NestJS 12 on Fastify, Prisma 6 over Postgres.

- `src/create-app.ts` builds the app (Helmet, CORS, global validation, Swagger) and is shared by `src/main.ts` (local server) and `src/vercel-entry.ts` (serverless handler).
- A global `JwtAuthGuard` protects every route unless it is marked `@Public()`; a global throttler rate-limits requests (login has a stricter limit). The JWT strategy reloads the student on each request, so deactivated accounts are rejected immediately.
- Feature modules (`tasks`, `subjects`, `progress`, `learning`, `announcements`, `bookmarks`) are plain services over `PrismaService`; `dashboard` composes them into the single aggregate call.
- A global exception filter shapes errors and hides internals outside development.
- Schema and migrations live in `prisma/`; `prisma/seed.ts` creates demo students for local use.

## Run locally

Needs Node 24+ and a Postgres instance.

```bash
npm ci
cp .env.example .env       # set DATABASE_URL and JWT_SECRET
npx prisma migrate dev
SEED_PASSWORD='choose-a-local-password' npm run seed
npm run start:dev          # http://localhost:3000/api/docs
```

`JWT_SECRET` is required: the app refuses to start without it. `./start.sh` wraps the same steps (and starts a `vidya-postgres` Docker container if one exists).

## Tests

```bash
npm run lint
npm run typecheck
npm run build
npm test                   # unit + mocked-database HTTP tests, no network or DB needed
```

`npm run test:e2e` runs `test/dashboard.e2e-spec.ts` against a real migrated and seeded database; set `DATABASE_URL`, `JWT_SECRET` and the same `SEED_PASSWORD` used for seeding. CI runs lint, typecheck, build and `npm test`.

## Deploy (Vercel)

`api/index.mjs` is a pre-bundled serverless entry (built from `scripts/vercel-shim.mjs` with `npm run bundle:vercel` and committed); `vercel.json` rewrites all paths to it, including Swagger. Rebuild the bundle after changing `src/`.

1. Create a Postgres database (for example Neon) and copy the connection string.
2. Apply migrations once: `DATABASE_URL=... npx prisma migrate deploy`
3. Import the repo in Vercel and set `DATABASE_URL`, `JWT_SECRET` (long random string) and optionally `JWT_EXPIRES_IN` (default `15m`).
4. Deploy and check `/api/v1/health`.

`postinstall` runs `prisma generate`. Prisma targets the `rhel-openssl-3.0.x` binary for Vercel's Node runtime.

## License

MIT — see [LICENSE](LICENSE).

Built by [SreeCharan Desu](https://www.sreecharandesu.in) · [more projects](https://www.sreecharandesu.in/work)
