# UniZ Hall Ticket

Student hall ticket lookup for RGUKT Ongole.

A student enters an admission number, adds a passport photo, previews the hall ticket, and submits. The photo is stored in Cloudinary. Each submission is written to the admin log.

## Architecture

```
studentList/
├── api/index.js              # Vercel serverless entry → backend/app
├── backend/
│   ├── app.js                # Express factory (no listen)
│   ├── server.js             # Local listen entry
│   ├── config/               # env, db, cors
│   ├── constants/            # admission, messages
│   ├── controllers/          # HTTP handlers (thin)
│   ├── services/             # student + PDF business logic
│   ├── middleware/           # rate limit, validate, requireDb
│   ├── models/               # Mongoose schemas
│   ├── errors/               # AppError + handler
│   ├── utils/                # logger, derive year/track
│   ├── data/                 # students.json, subjects
│   └── scripts/seed.js
├── frontend/
│   ├── src/
│   │   ├── api/              # fetch client
│   │   ├── components/       # UI
│   │   ├── constants/
│   │   ├── hooks/            # useStudentLookup
│   │   └── lib/
│   └── dist/                 # Vite build output (gitignored)
├── vercel.json
└── package.json              # npm workspaces
```

## Local development

```bash
cp .env.example backend/.env          # fill MONGODB_URI
cp frontend/.env.example frontend/.env

npm install
npm run seed
npm run dev:api    # http://localhost:5000
npm run dev        # http://localhost:5173
```

## Vercel (critical)

1. **Root Directory** = empty / `.` (repo root) — **not** `frontend` or `frontEnd`
2. Env vars: `MONGODB_URI`, `CLIENT_ORIGIN`, `DEFAULT_TRACK`
3. Do **not** set `VITE_API_BASE`
4. Atlas Network Access: allow `0.0.0.0/0` for serverless

`vercel.json` builds `frontend` → `frontend/dist` and routes `/api/*` to `api/index.js`.

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Liveness + DB readiness |
| GET | `/api/students/:id` | Public student lookup |
| GET | `/api/students/:id/download` | Registration PDF |
| POST | `/api/students/:id/hall-ticket` | Submit the passport photo |
| GET | `/api/admin/downloads` | Download log table (not linked in UI) |

### Download log

```
https://YOUR-DOMAIN/api/admin/downloads?format=html
```

- **Download Excel** button on the page (or `?format=excel`)
- Per-row **View photo** link for each submitted photo

JSON: `/api/admin/downloads?format=json&limit=100`
