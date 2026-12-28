# Web (`apps/web`)

React + Vite application for TransitOps.

## Run

```bash
npm ci
npm run dev
```

Set `VITE_API_URL` to the API origin when the backend is not on `http://localhost:8000`. Leave it unset on a Vercel production build to review the UI in demo mode.

## Production

- Web: [https://transitops-beta.vercel.app](https://transitops-beta.vercel.app)
- API: [https://transitops-api-five.vercel.app](https://transitops-api-five.vercel.app)

For a production web build that talks to the live API, set `VITE_API_URL=https://transitops-api-five.vercel.app`.

## Vercel

See the root [README](../../README.md) for exact project settings. Keep the Vercel Root Directory at `apps/web` unless you deploy from the repository root with the root `vercel.json`.

## Structure

```
src/
  components/
    ui/           # shared primitives (Button, Card, Badge, …)
    layout/       # application shell and navigation
    forms/        # validated form fields
  pages/          # route-level screens
  hooks/          # auth and data hooks
  lib/
    api/          # HTTP client and endpoints
    demo/         # in-browser workspace used when no API URL is set
    validators.ts # client-side validation
  types/          # shared TypeScript contracts
  constants/      # routes and status maps
  styles/         # design tokens
```

## Conventions

1. **Pages** compose components; use `lib/api` for HTTP
2. **Components** stay presentational where possible
3. **Hooks** hold reusable async and session logic
4. **Types** mirror API response shapes
