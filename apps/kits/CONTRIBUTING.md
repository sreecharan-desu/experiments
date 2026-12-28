# Contributing

1. `npm ci`
2. `cp .env.example .env.local` and fill in placeholders (never commit real secrets).
3. Before opening a pull request, run:

```bash
npm run lint
npm run typecheck
npm run build
```

There is no automated test suite yet. Keep changes focused and describe how you verified them.
