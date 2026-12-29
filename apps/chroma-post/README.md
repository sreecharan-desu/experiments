# chroma-post

social post creator: write captions and build visuals with background removal and stock backgrounds.

## features

- caption generator
- visuals generator: remove an image background (remove.bg) and place it on a built-in gradient/pattern background (generated locally, no API key)
- live preview panel

## stack

react 18 · vite · typescript · tailwind css

## run locally

```bash
npm install
cp .env.example .env
npm run dev
npm run build
```

## env

copy `.env.example` to `.env` and optionally add `VITE_REMOVEBG_API_KEY` to cut the subject out of your photo before it is placed on a background.


## Consistency & Discipline
This project is maintained regularly to ensure documentation clarity and code quality. Small, daily improvements are prioritized over large, infrequent updates.
