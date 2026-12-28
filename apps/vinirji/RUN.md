# Vinisport — run in VS Code

## Requirements
- [Node.js 18+](https://nodejs.org/) (LTS recommended)
- A MongoDB Atlas cluster (or local MongoDB)
- VS Code (or Cursor)

## 1. Open the project
1. Unzip this folder.
2. In VS Code: **File → Open Folder…** and select the unzipped `vinirji` folder  
   (or open `vinirji.code-workspace`).

## 2. Create env file (required — secrets are not in the zip)
Copy the example file:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/vinirji?retryWrites=true&w=majority
JWT_SECRET=change-me-to-a-long-random-string
PORT=5001
```

Optional frontend override (defaults to `http://localhost:5001`):

```bash
# frontend/.env
VITE_API_URL=http://localhost:5001
```

## 3. Install dependencies
In the VS Code terminal:

```bash
cd backend && npm install
cd ../frontend && npm install
```

## 4. Seed demo data (first time)
```bash
cd backend && npm run seed:ubr
```

## 5. Run the app

### Option A — VS Code tasks (easiest)
**Terminal → Run Task… → Run Vinisport**  
(starts backend + frontend together)

### Option B — two terminals
```bash
# Terminal 1 — API
cd backend && npm run dev

# Terminal 2 — UI
cd frontend && npm run dev
```

| Service  | URL |
|----------|-----|
| Frontend | http://localhost:5173 |
| Backend  | http://localhost:5001 |

Open: **http://localhost:5173**

## Demo logins (after seed)
| Role | Email | Password |
|------|--------|----------|
| Admin | `vinirjisportsadmin@gmail.com` | `VinirjiAdmin@123` |
| Players | `bdp01@gmail.com` … `bdp32@gmail.com` | `bdp##@123` (e.g. `bdp01@123`) |

## Useful VS Code tasks
- **Run Vinisport** — backend + frontend
- **Seed UBR demo** — reset demo users + sample event
- **Record demo video** — Playwright walkthrough (optional)

## Troubleshooting
- **Mongo connect errors** — check `MONGODB_URI`, Atlas Network Access (allow your IP), and DB user password.
- **Frontend can’t reach API** — confirm backend is on port 5001; set `VITE_API_URL` if needed.
- **Port in use** — stop other processes on 5001 / 5173, or change `PORT` in `backend/.env`.
