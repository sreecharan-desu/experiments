# vinirji

badminton events platform (vinisport): registration, partner picking, match generation and round display.

## features

- player registration for events and leagues
- partner picking
- match generation and round display
- admin and player logins
- playwright script that records a demo walkthrough

## stack

react 19 + vite · tailwind css · express · mongodb (mongoose) · jwt

```
backend/          express api + mongodb (port 5001)
frontend/         react + vite ui (port 5173)
docs/             plans and specs
scripts/          playwright demo recorder
ubr-inspiration/  reference screenshots
```

## run locally

```bash
cd backend && npm install && cp .env.example .env
npm run seed:ubr                     # demo data
npm run dev                          # http://localhost:5001
cd ../frontend && npm install && npm run dev    # http://localhost:5173
```

open http://localhost:5173/dashboard?view=leagues. vs code users can run the "run vinisport" task, or open `vinirji.code-workspace`.

record a demo: `cd backend && npm run seed:ubr && cd .. && npm run demo:record` (writes `demo/vinisport-ubr-demo.mp4`).

## env

copy `backend/.env.example` to `backend/.env`: `MONGODB_URI`, `JWT_SECRET`.
