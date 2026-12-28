# hackx-slides

Markdown learning tracks I put together for hackx — lessons rendered as a readable web app.

**Live:** https://hackx-slides.vercel.app

Tracks live under `content/tracks/<track-id>/` with a `meta.json` and ordered `lessons/*.md`. Markdown gets inline code chips and highlighted code blocks.

## How to run

```bash
npm install
npm run dev          # http://localhost:3000
npm run build
```

No environment variables.

## Stack

Next.js 16 · React 19 · Tailwind CSS 4 · TypeScript · gray-matter · react-markdown

## Tests

None. Lint with `npm run lint`.

## License

MIT
