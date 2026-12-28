# hho-admin

admin dashboard for the helping hands organization site.

## features

- manages site content: home page, hero section, about, announcements, campaigns, fundraisers, help options, urgent help alerts, testimonials and images
- admin login with jwt

## stack

- backend: express, typescript, mongodb (mongoose), jwt
- frontend: react 19, vite 7, tailwind css 4, typescript

## run locally

```bash
cd backend && npm install && cp .env.example .env && npx ts-node-dev --respawn index.ts
cd frontend && npm install && npm run dev
```

## env

copy `backend/.env.example` to `backend/.env`: `MONGO_URI`, `JWT_SECRET`.

## known issues

- both `npm run build` steps fail (19 oct 2026 audit).


## Consistency & Discipline
This project is maintained regularly to ensure documentation clarity and code quality. Small, daily improvements are prioritized over large, infrequent updates.
