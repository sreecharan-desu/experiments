# Debugging Prompts

Systematic debug prompts for frontend, backend, and production issues.

**120 prompts** · copy, paste, ship.

---

## JavaScript & TypeScript (1–25)

1.

> TypeError: {{message}} at {{location}}
> Code:
> {{paste}}
> Fix and explain.
2.

> Undefined is not a function — trace call stack:
> {{stack}}
3. Promise rejection unhandled: {{reason}}. Find missing catch.
4. Async race — {{symptom}}. Fix with proper await/ordering.
5. Closure bug — loop variable wrong value. Classic fix.
6. this binding issue in {{context}}. Modern fix preferred.
7. JSON.parse fails on {{data source}}. Validate and safe parse.
8. Date/timezone off by {{hours}}. Fix with {{library or native}}.
9. Floating point comparison bug: {{example}}.
10. Deep clone / reference mutation in {{object}}.
11. Optional chaining needed? Review {{file}} for null access.
12. Type narrowing issue — TS error: {{error}}.
13. Generic type constraint error: {{paste types}}.
14. Module not found / wrong import path after refactor.
15. Circular dependency causing {{symptom}}.
16. Event listener memory leak in {{component}}.
17. Debounce/throttle needed for {{handler}}?
18. Strict mode double invoke exposing bug: {{describe}}.
19. Symbol/key collision in {{map/object}}.
20. BigInt/Number mixup in {{calculation}}.
21. RegExp catastrophic backtracking on {{input pattern}}.
22. Prototype pollution risk in {{merge function}}?
23. Worker/thread message serialization issue.
24. Dynamic import fails in {{environment}}.
25. Source map points wrong — debug built code issue.

## React & Next.js (26–50)

1. Hydration error: Text content does not match. Component: {{name}}.
2. Too many re-renders — find setState loop in {{component}}.
3. useEffect running too often — dependency array fix.
4. Stale closure in useEffect fetching {{data}}.
5. Key prop warning / list reorder bug in {{list}}.
6. Context value causing full tree re-render.
7. Ref null on first render — pattern fix for {{use case}}.
8. Suspense boundary never resolves for {{component}}.
9. Server Component importing client-only module.
10. Client Component async — not allowed. Restructure {{page}}.
11. next/image wrong sizes/layout shift on {{page}}.
12. Dynamic route param undefined in {{route}}.
13. Middleware blocking legitimate request to {{path}}.
14. cookies() / headers() used wrong in App Router.
15. fetch cache unexpected — debug cache option for {{request}}.
16. revalidatePath not updating {{page}}.
17. Parallel routes modal not closing — intercepting route bug.
18. Link prefetch causing {{issue}}.
19. Font flash FOIT/FOUT on {{site}}.
20. Script third-party blocking render — strategy fix.
21. React 19 / Next 15 migration error: {{message}}.
22. Form action vs onSubmit confusion in {{form}}.
23. useSearchParams suspend boundary missing.
24. Error boundary not catching {{error type}}.
25. Portal/modal z-index stacking context issue.

## Backend & database (51–75)

1.

> SQL query slow — EXPLAIN mindset for:
> {{query}}
2. N+1 query in {{endpoint}} — fix with join/batch.
3. Transaction deadlock on {{operation}}.
4. Migration failed mid-deploy — recovery steps.
5. Unique constraint violation — upsert pattern for {{table}}.
6. Connection pool exhausted under load.
7. ORM returns wrong relation count — debug {{orm}} query.
8. SQLite locked — WAL mode and concurrent writes.
9. Postgres JSONB query not using index.
10. Null vs empty string mismatch in {{column}}.
11. Timezone stored wrong in {{timestamp column}}.
12. Soft delete breaking unique index — pattern fix.
13. Webhook processed twice — idempotency key design.
14. API 413 payload too large for {{upload}}.
15. CORS preflight fails on {{method}} request.
16. JWT expired/invalid — refresh flow debug.
17. Session not persisting across deploys.
18. Rate limit false positives for {{ip/user}}.
19. Background job stuck in {{queue}}.
20. File path traversal risk in {{upload handler}}?
21. Env var type coercion bug (string 'false' is truthy).
22. Redis/cache stale data after {{update}}.
23. GraphQL overfetching causing {{performance issue}}.
24. REST status code wrong for {{error case}}.
25. Pagination cursor skips/duplicates items.

## Production & DevOps (76–100)

1. Works locally, 500 on Vercel. Logs: {{paste}}. Environment diff checklist.
2. Build OOM on CI — reduce memory or split build.
3. Edge vs Node runtime incompatibility: {{api route}}.
4. Cold start timeout on {{serverless function}}.
5. SSL/certificate error on {{domain}}.
6. DNS propagation / wrong CNAME for {{subdomain}}.
7. CDN caching stale HTML for {{path}}.
8. Source maps exposed in production — risk?
9. Secret leaked in client bundle — find with {{tool/approach}}.
10. Docker container exits immediately — logs: {{paste}}.
11. Health check failing but app works — probe fix.
12. Log noise drowning signal — what to log for {{feature}}.
13. Alert fatigue — which alerts matter for {{service}}.
14. Rollback procedure after bad deploy of {{version}}.
15. Feature flag stuck on for subset of users.
16. A/B test contamination between variants.
17. Analytics undercounting — tracking bug on {{event}}.
18. Sentry error grouped wrong — fingerprint fix.
19. 502 bad gateway from upstream {{service}}.
20. Timeout between services — retry/backoff config.
21. Disk full on {{server}} — find large files approach.
22. Permission denied on deploy user for {{resource}}.
23. GitHub Action failing step: {{log paste}}.
24. Preview deployment env vars missing.
25. Production data leak in preview/staging — isolation check.

## Systematic debug process (101–120)

1. Bug: {{symptom}}. Help me write reproduction steps.
2. Binary search which commit introduced {{bug}} — git strategy.
3. Minimal repro extraction from large codebase for {{issue}}.
4. Hypothesis list ranked by likelihood for {{intermittent bug}}.
5. Logging strategy to capture next occurrence of {{rare bug}}.
6. Divide and conquer — isolate frontend vs backend for {{symptom}}.
7. Rubber duck template — explain problem structure for {{issue}}.
8. Compare working vs broken environment diff checklist.
9. Post-fix regression test description for {{bug}}.
10. When to stop debugging and rewrite {{module}} instead.
11. Performance profiling plan before guessing optimizations.
12. User report vague ('it broke') — questions to ask.
13. Heisenbug only in production — debug without console.
14. Bisect dependencies for conflict after npm update.
15. Capture HAR/network timeline analysis for {{request failure}}.
16. Memory profiling steps for Node {{service}}.
17. CPU flame graph interpretation help for {{slow endpoint}}.
18. Document root cause analysis template fill for {{incident}}.
19. Prevent recurrence checklist after fixing {{bug class}}.
20. Debug partner mode — ask me one question at a time about {{issue}}.
