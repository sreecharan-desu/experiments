# Contributing

1. Use Node 20 or newer and install with `npm ci`.
2. Copy `.env.example` to `.env` only if you need live collector runs. The dashboard and tests work without a key.
3. Before opening a pull request, run `npm run check` (lint, typecheck, tests, build).
4. Add or update tests in `src/**/*.test.ts` for any behaviour change or bug fix.
5. Keep changes focused. Never commit `.env` files or API keys.
