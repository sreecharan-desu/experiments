# Cursor Prompts

Copy-paste prompts optimized for Cursor — scaffold features, debug, review, and ship in your codebase.

**120 prompts** · copy, paste, ship.

---

## Feature scaffolding (1–20)

1. Add a {{feature}} to this Next.js app. Match existing patterns. Requirements: {{list}}. Minimal diff.
2. Scaffold a new API route for {{resource}}. Include validation, error handling, and types.
3. Create a reusable {{component}} component. Props: {{list}}. Match design system in {{reference file}}.
4. Add {{feature}} behind a feature flag. Default off. Include env var check.
5. Implement {{feature}} using Server Actions. Validate input with zod. Return typed errors.
6. Add infinite scroll to {{list}} using existing data-fetch pattern in the codebase.
7. Create a settings page for {{section}}. Form with save/cancel. Optimistic UI optional.
8. Add search to {{page}}. Debounce 300ms. Filter client-side if dataset is small.
9. Implement dark mode toggle using CSS variables already in globals.css.
10. Add export to CSV for {{table}}. Client-side generation. Filename includes date.
11. Create a modal for {{action}}. Focus trap, escape to close, match existing dialog pattern.
12. Add pagination to {{list}}. URL search params for page. Preserve filters.
13. Implement file upload for {{type}}. Max size {{size}}. Show progress and errors.
14. Add toast notifications for {{actions}} using existing notification pattern if any.
15. Create a dashboard widget showing {{metric}}. Fetch from {{api}}. Loading and empty states.
16. Add keyboard shortcut {{key}} for {{action}}. Document in component comment.
17. Implement drag-and-drop reorder for {{list}}. Persist order to {{storage}}.
18. Add multi-step wizard for {{flow}}. Steps: {{list}}. Back/next validation.
19. Create admin-only route {{path}}. Check auth in middleware or layout.
20. Add webhook handler for {{provider}}. Verify signature. Idempotent processing.

## Refactoring (21–35)

1. Refactor {{file}} for readability. No behavior change. Smaller functions only where obvious.
2. Extract duplicated logic from {{files}} into a shared util. Update all call sites.
3. Replace prop drilling in {{component tree}} with context. Minimal scope.
4. Convert {{component}} from client to server component where possible. Move interactivity down.
5. Split {{large file}} into focused modules. Same public API.
6. Rename {{old}} to {{new}} across codebase. Update imports and tests.
7. Remove dead code in {{directory}}. List what you removed and why it's safe.
8. Replace any types with proper TypeScript types in {{file}}.
9. Consolidate {{n}} similar components into one with variants prop.
10. Migrate {{feature}} from fetch to React Query / SWR. Match project conventions.
11. Replace inline styles with Tailwind using existing design tokens.
12. Extract magic strings in {{file}} to constants.ts.
13. Simplify nested ternaries in {{component}}. Early returns preferred.
14. Refactor {{api route}} to use shared error handler pattern.
15. Move business logic from {{component}} to {{service/lib file}}.

## Debugging & fixes (36–55)

1.

> Error when {{action}}: {{message}}
> Stack: {{stack}}
> Code: {{paste}}
> Fix with minimal diff. Explain root cause.
2. This works locally but fails in production. Symptom: {{symptom}}. Env: Vercel. Diagnose.
3. Hydration mismatch on {{page}}. Find server/client divergence. Fix.
4. Race condition when {{action}}. Reproduce mentally, then fix with proper async handling.
5. Memory leak suspected in {{component}}. Review effects and subscriptions.
6. CORS error calling {{endpoint}}. Fix server headers or proxy config.
7. SQLite/Postgres query returns wrong data. Query: {{paste}}. Expected vs actual.
8. Auth redirect loop on {{route}}. Trace middleware and session logic.
9. Image not loading from {{source}}. Check Next.js Image config and domains.
10. Build fails with: {{error}}. Fix TypeScript/ESLint issue without disabling rules.
11. API returns 500 on {{endpoint}}. Add logging, find cause, fix.
12. Form submits but data not saved. Trace client → API → DB.
13. Stale data after mutation. Fix cache invalidation or revalidation.
14. Mobile layout broken on {{page}}. Fix responsive classes only.
15. Safari-specific bug: {{symptom}}. WebKit workaround if needed.
16. Infinite re-render in {{component}}. Find dependency issue.
17. Webhook signature verification fails for {{provider}}. Fix raw body parsing.
18. Env var undefined in production but set in Vercel. Debug loading.
19. PDF/download corrupted. Check headers and buffer handling.
20. Test flaky: {{test name}}. Stabilize without weakening assertions.

## Code review (56–70)

1.

> Review this diff for bugs, security issues, and edge cases. Be specific.
> 
> {{paste diff}}
2. Does this PR match our codebase conventions? List inconsistencies.
3. Security review: {{feature}}. Check auth, input validation, secrets exposure.
4. Performance review of {{change}}. Any N+1 queries or unnecessary re-renders?
5. Accessibility review of {{component}}. WCAG basics: labels, focus, contrast.
6. Suggest simplifications for this PR without losing functionality.
7. What tests are missing for {{feature}}? List cases, don't write all of them.
8. Review error handling in {{api route}}. Are all failure paths covered?
9. Is this abstraction worth it? {{describe change}}. Honest take.
10. Review database migration {{file}}. Safe for production? Rollback plan?
11. Check for PII logging or exposure in {{change}}.
12. Review rate limiting and abuse prevention for {{endpoint}}.
13. Compare this implementation to industry best practice for {{pattern}}.
14. What would break at 10x traffic? Review {{feature}}.
15. Final pass: anything that would embarrass us in production?

## Testing (71–85)

1. Write unit tests for {{function}}. Cover happy path and edge cases.
2. Add integration test for {{api route}}. Mock DB if needed.
3. E2E test for {{user flow}} using Playwright. Keep it stable.
4. Fix failing test: {{output}}. Determine if test or code is wrong.
5. Add test fixtures for {{entity}}. Realistic but anonymized data.
6. Test error states for {{component}}. Loading, empty, error UI.
7. Snapshot test worth it for {{component}}? If yes, write one. If no, explain.
8. Add contract test for {{external api}} response shape.
9. Property-based or fuzz ideas for {{parser/validator}}.
10. Test auth guards: unauthenticated, wrong role, expired session.
11. Mock {{service}} consistently across test suite.
12. Add regression test for bug: {{description}}.
13. Coverage gap analysis for {{module}}. Prioritize critical paths.
14. Test timezone handling for {{feature}}.
15. Load test plan for {{endpoint}}. Don't run it, just document approach.

## Next.js & full-stack (86–105)

1. Add metadata and OG tags to {{page}}. Use Next.js App Router metadata API.
2. Implement ISR/revalidation strategy for {{page}}. Explain cache choice.
3. Add middleware auth for {{routes}}. Public vs protected paths.
4. Optimize {{page}} LCP. Image, font, and bundle suggestions.
5. Create parallel route or intercepting route for {{modal pattern}} if appropriate.
6. Add rate limiting to {{api}} using Upstash or in-memory for dev.
7. Implement Stripe/Razorpay checkout flow for {{product}}. Webhook verify included.
8. Add email via Resend for {{trigger}}. Template + error handling.
9. Cron job / scheduled task for {{job}}. Vercel cron or alternative.
10. Migrate page from Pages Router pattern to App Router. {{path}}
11. Add i18n for {{locales}}. Minimal setup.
12. Generate sitemap and robots.txt for marketing pages.
13. Implement CSP headers for {{app}}. Balance security and dev experience.
14. Add structured data JSON-LD for {{product page}}.
15. Server Component data fetch vs client — recommend for {{page}} and implement.
16. Streaming SSR for slow {{section}}. Suspense boundaries.
17. Edge runtime for {{route}}? Evaluate and implement if beneficial.
18. Add health check endpoint for monitoring.
19. Document env vars needed for {{feature}} in .env.example comments.
20. Production checklist for shipping {{feature}}.

## Docs & workflow (106–120)

1. Write a concise README section for {{feature}}. Setup and usage.
2. Generate JSDoc for public functions in {{file}}.
3. Create ADR (Architecture Decision Record) for choosing {{tech}} over {{alternative}}.
4. Write PR description for {{change}}. Summary, test plan, screenshots note.
5. Suggest commit message for these changes: {{summary}}.
6. Create runbook for deploying {{service}} and rolling back.
7. Document API {{endpoint}} for frontend consumers. Request/response examples.
8. Add inline comment only where logic is non-obvious in {{file}}.
9. Generate changelog entry for {{release}} from git commits style.
10. Onboarding steps for new dev on {{module}}.
11. Create troubleshooting guide for common {{feature}} errors.
12. Suggest folder structure for new {{module}} matching this repo.
13. Lint/format fix only in {{files}}. No logic changes.
14. Find and update outdated dependencies related to {{feature}}. Safe bumps only.
15. Prepare demo script for showing {{feature}} to stakeholders.
