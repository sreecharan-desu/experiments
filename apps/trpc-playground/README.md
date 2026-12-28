# trpc-playground

trpc playground: a standalone server with mongodb and jwt middleware, plus next.js and react clients.

```
server/   trpc server (mongoose, jwt)
client/   node client
next/     next.js app with trpc api route (todo and user routers)
react/    react + vite client
```

## stack

@trpc/server 10 · zod · mongoose · jsonwebtoken · next.js 13 · react 18 · vite · typescript

## run locally

```bash
npm install && cp .env.example .env
npx tsx --env-file=.env server/index.ts      # :3000
cd next && npm install && npm run dev
cd react && npm install && npm run dev
```

## env

copy `.env.example` to `.env`: `MONGODB_URI`, `JWT_SECRET`.


## Consistency & Discipline
This project is maintained regularly to ensure documentation clarity and code quality. Small, daily improvements are prioritized over large, infrequent updates.
