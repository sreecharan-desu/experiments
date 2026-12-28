# portal

Build tooling for the experiments site. It turns `apps/` + `experiments.json` into `dist/`, which is what Vercel serves (`"outputDirectory": "dist"` in the root `vercel.json`). Nothing under `apps/` is ever modified: every app is built from a temporary copy in `portal/.work/<slug>`.

## Usage

```sh
cd portal
npm install
node build.mjs            # full rebuild: install + build every live candidate, verify, generate everything
node build.mjs --reuse    # skip the slow app builds, reuse portal/.work/out
node check.mjs            # every route returns 200 under emulated Vercel rewrites
node shots.mjs            # portal screenshots -> portal/shots/
```

Playwright needs a Chromium in `~/.cache/ms-playwright` (`npx playwright install chromium` if missing).

## What the build does

1. **Live candidates** (`candidates.json`) are copied to `.work/<slug>`, patched, installed with `npm install --legacy-peer-deps`, and built:
   - Vite: `vite build --base=/<slug>/` (skips `tsc -b`); `BrowserRouter`/`createBrowserRouter` get `basename`.
   - Next.js: `output: 'export'`, `basePath: '/<slug>'`, `trailingSlash`, unoptimized images. If export fails, server-only route handlers and dynamic metadata routes are removed from the copy and it retries.
   - Plain HTML: copied as is.
   - Root-absolute references to `public/` files (`"/logo.png"`) are prefixed with `/<slug>`.
   - Per-app patches (`forceStatic`, `replace`) live in `candidates.json`; e.g. aloe's `/api/state` is exported as a static snapshot of its committed `data/`.
   - Entries with `"force": "overview"` are not built; the reason is recorded (in `manifest.json` only, never on the public page).
   - Other optional keys: `settleMs` (extra wait before the preview for long intro animations), `previewHide` (CSS selectors hidden in the preview only, for transient backend-error banners), `dropDeps` (workspace-only packages removed from the temp copy's `package.json`), `env` (build-time placeholders, e.g. Firebase keys).
   - Next.js exports drop routes that cannot be static (no `generateStaticParams`, `force-dynamic`) from the temp copy and retry. Plain-HTML apps get a `<base href>` so relative assets work at `/<slug>` and `/<slug>/`.
2. **Verification**: each live app is opened in headless Chromium at `/<slug>` through a server that emulates `vercel.json` (`lib/serve.mjs`). The page is settled first (loaders/intro screens gone, DOM stable). It must render content, not be stuck on a loader, throw no uncaught error and have no 404 for its own JS/CSS, at both `/<slug>` and `/<slug>/`. A 1280x720 screenshot becomes `dist/previews/<slug>.webp`. Apps that fail fall back to overview.
3. **Overview pages** for everything else: `dist/<slug>/index.html` (README, file tree, stack, GitHub link) plus a generated thumbnail.
4. Oversized images in live apps are re-encoded in place (same name and format) to keep `dist/` small.
5. Writes `dist/index.html` (card grid), `dist/experiments.json` (adds `title`, `kind`, `path`), the root `vercel.json`, and `manifest.json`.

## Files

- `candidates.json` – apps tried as live: framework, source subdir, patches, forced fallbacks and reasons.
- `manifest.json` – result per slug: `kind` (live/overview), build dir, notes, fallback reason, verification stats.
- `lib/` – builders, router/rewrite generation, static server, verifier, page templates, icon/title mapping.

## Gitignored

`node_modules/`, `portal/.work/` (temp copies, build outputs, logs, shots), `.next/`.
