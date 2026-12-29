# hho-site

I built this for Helping Hands Organization (HHO) — a student-led nonprofit at RGUKT Ongole. The site covers about, announcements, fundraising, urgent help, impact stories, and a photo gallery.


![HHO site](public/og-image.webp)

## Architecture

A single-page Next.js App Router site, statically prerendered.

- `app/page.tsx` renders the page and the help/donate modals.
- `components/` holds the section components (About, Hero, Announcements, Gallery, etc).
- `lib/api.ts` is the static content and the fallback for every section.
- `lib/site.ts` has the pure logic: validating and mapping the remote content payload, urgent-announcement detection, donation helpers, and the admin shortcut buffer.

After first paint the page tries to fetch content from the admin API (`https://api.hhoadmin.sreecharandesu.in`). The payload is used only if every expected section is present. Otherwise, or if the request fails, the static content stays. Sections the remote payload doesn't provide (such as the urgent alert) are kept from the static data.

Typing `admin` anywhere on the page redirects to the separate admin dashboard.

## Run locally

Requires Node 20+ (CI uses 24).

```bash
npm install
npm run dev        # http://localhost:3000
```

No environment variables are needed. Optionally set `NEXT_PUBLIC_HHO_API_URL` to load live content from an admin API; without it the bundled static data is used.

## Scripts

| Command | What it does |
|---|---|
| `npm run lint` / `npm run typecheck` | `tsc --noEmit` |
| `npm test` | unit tests (Node's built-in test runner, no network) |
| `npm run build` | production build |
| `npm start` | serve the production build |

## Tests

```bash
npm test
```

Tests live in `tests/` and cover the logic in `lib/site.ts` and the shape of the static content. They don't touch the network.

CI (`.github/workflows/ci.yml`) runs lint, tests and build on pull requests and pushes to `main`.

## Deployment

The build output is a static page, so any Next.js-capable host works (the live site is at the URL above). Run `npm run build` and deploy the result.

## Stack

Next.js 15, React 19, TypeScript, Tailwind CSS 4, Framer Motion.

## License

MIT — see [LICENSE](LICENSE).
