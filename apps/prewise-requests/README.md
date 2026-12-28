# Request Desk

A small full-stack app for creating, submitting and reviewing requests through a fixed workflow. Every rule (who can do what, and which status changes are allowed) is enforced on the backend.

**Live:** https://prewise-requests.vercel.app

Built with Next.js 16 (App Router), TypeScript and Zod. Storage is in-memory by default, or Postgres when `DATABASE_URL` is set (the live demo uses Neon).

## Run it locally

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint       # typecheck (tsc --noEmit)
npm test           # unit and API tests
npm run build      # production build
```

No database or other services are needed. With no `DATABASE_URL`, data lives in memory and resets when the server restarts.

### Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | No | Postgres connection string (Neon, Supabase or any Postgres). Tables are created on first use. See `db/schema.sql`. |

Copy `.env.example` to `.env.local` to set it.

## Tests and CI

`npm test` runs Vitest against the route handlers directly with the in-memory store, so it needs no network, database or environment variables. It covers the workflow table, every status code in the API table below, visibility rules, the optimistic status check in the store, and error mapping. The Postgres store is not covered by automated tests.

GitHub Actions (`.github/workflows/ci.yml`) runs `npm run lint`, `npm test` and `npm run build` on every pull request and push to `main`.

## Deployment

The app is a standard Next.js build and runs on Vercel or any Node 20+ host (`npm run build && npm start`). Serverless instances do not share memory, so set `DATABASE_URL` for any deployment with more than one instance; the tables are created on first use.

## Using the app

There is no sign-up. Pick a user from the **Acting as** menu (stored in the browser):

| User | Role |
| --- | --- |
| Asha | Creator |
| Ravi | Creator |
| Meera | Reviewer |

A Creator writes a draft, submits it, and can cancel it until it is decided. A Reviewer sees submitted and decided requests and approves or rejects the submitted ones. The detail panel shows only the actions the current user is allowed to take, plus the full status history.

## Workflow

```
Draft ──submit──▶ Submitted ──approve──▶ Approved
  │                  └───────reject───▶ Rejected
  └──cancel──▶ Cancelled ◀──cancel── (from Submitted)
```

| Action | From | To | Who |
| --- | --- | --- | --- |
| `submit` | Draft | Submitted | Creator who owns it |
| `approve` | Submitted | Approved | Reviewer |
| `reject` | Submitted | Rejected | Reviewer |
| `cancel` | Draft, Submitted | Cancelled | Creator who owns it |

This table lives in one place, `src/lib/domain/workflow.ts`, and `assertTransition()` is the only way a status can change.

## API

All requests identify the user with an `x-user-id` header. Responses are `{ "data": ... }` on success and `{ "error": { "code", "message", "details" } }` on failure.

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| GET | `/api/users` | | Seeded users and roles |
| GET | `/api/requests?status=Submitted` | | Creators get their own; reviewers get everything except drafts. `status` is optional |
| POST | `/api/requests` | `{ title, description }` | Creator only. Starts as Draft |
| GET | `/api/requests/:id` | | Includes `availableActions` and `history` |
| PATCH | `/api/requests/:id` | `{ title?, description? }` | Owner only, Draft only |
| POST | `/api/requests/:id/transitions` | `{ action }` | `submit`, `approve`, `reject` or `cancel` |
| GET | `/api/health` | | Shows which storage is active |

Status codes:

| Code | When |
| --- | --- |
| 400 `VALIDATION_ERROR` | Bad JSON, missing or invalid fields, unknown fields, bad id or action. `details` lists each field and its message |
| 401 `UNAUTHENTICATED` | Missing or unknown `x-user-id` |
| 403 `FORBIDDEN` | Wrong role, or a creator acting on someone else's request |
| 404 `NOT_FOUND` | No such request, or one the user is not allowed to see |
| 409 `INVALID_TRANSITION` | The action is not allowed from the current status. `details` has the current status and the allowed ones |
| 409 `CONFLICT` | Someone else changed the request at the same moment |

Example:

```bash
curl -X POST localhost:3000/api/requests \
  -H 'content-type: application/json' -H 'x-user-id: u-creator-1' \
  -d '{"title":"Laptop","description":"Laptop for the new designer"}'

curl -X POST localhost:3000/api/requests/<id>/transitions \
  -H 'content-type: application/json' -H 'x-user-id: u-reviewer-1' \
  -d '{"action":"approve"}'
# 409 {"error":{"code":"INVALID_TRANSITION","message":"Cannot approve a request that is Draft..."}}
```

## Architecture

```
src/
  app/
    api/...                 Route handlers: read the header, parse with Zod, call the service, map errors
    components/             Client dashboard (React)
  lib/
    domain/
      types.ts              Roles, statuses, actions, entities
      workflow.ts           Transition table and assertTransition()
      errors.ts             AppError with a code and HTTP status
    services/requests.ts    Business rules: visibility, ownership, create, edit, transition
    store/                  RequestStore interface, in-memory and Postgres versions
    validation.ts           Zod schemas
    http.ts                 Response helpers, actor lookup, error mapping
tests/                      Vitest: workflow rules and the API end to end
```

The layers only point inward. Route handlers know about HTTP, the service knows the rules, and the store only saves and loads. The service throws `AppError`, and `http.ts` turns it into the response, so status codes are decided in one place.

## Design decisions

- **One transition function.** Role, ownership and status checks all run in `assertTransition()`, so the UI, the API and the tests share one definition of the workflow. The UI asks the server for `availableActions` instead of repeating the rules.
- **Safe status changes.** The store updates a request only if it is still in the status the rule was checked against (`UPDATE ... WHERE status = $from`). If two people act at once, one wins and the other gets `409 CONFLICT`.
- **History.** Every change is recorded with who made it and when, which is shown in the UI.
- **Strict input.** Zod schemas reject unknown fields, so a client cannot set `status` or `createdBy` directly.
- **Storage behind an interface.** In-memory meets the "runs locally without extra infrastructure" requirement. Postgres is used in deployment because serverless instances do not share memory.

## Assumptions

- Authentication is out of scope. The PRD defines users only by id and role, so users are seeded and chosen with a header. A real app would take the user from a session.
- A Creator can only see and act on their own requests. Reviewers do not see drafts.
- "Cancel before approval" covers Draft and Submitted. Approved, Rejected and Cancelled are final.
- Drafts can be edited by their owner. Once submitted, a request is locked.
- Titles are 3 to 120 characters and descriptions 10 to 2000, after trimming.

## License

MIT, see `LICENSE`.
