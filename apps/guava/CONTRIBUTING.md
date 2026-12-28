# Contributing

Requires Node 22+.

```bash
npm ci
npm run dev
```

Before opening a pull request, make sure these pass:

```bash
npm run lint
npm test
npm run build
npm run test:e2e   # first run: npx playwright install --with-deps chromium
```

- Keep changes focused and add a test for any bug you fix.
- Attendance math lives in `src/attendance.ts`; keep it integer-only.
- CI runs the same commands on every pull request.
