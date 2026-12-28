# manusmriti-intern-tasks

sreecharan desu · b.tech cs, iiit andhra pradesh · 2027

three independently runnable apps for the **ai developer intern** round: a bcrypt/jwt auth service with a react ui, a magic-byte file upload api, and a prompt-based ticket classifier. product engineering only. no training. no notebooks.

## layout

```
backend/02-auth-workflow          bcrypt + JWT API and React login
backend/12-file-upload            JPEG/PNG uploads, 5MB, magic-byte check
ai/07-ticket-classifier           Gemini/OpenAI JSON → category allowlist
```

python apps are [uv](https://astral.sh/uv/) packages (`src/` layout, lockfile, `pytest`). the auth ui is vite + react 19.

## stack

fastapi · python 3.12 (uv) · pytest · react 19 + vite · nodemailer · gemini / openai

## run locally

requires python 3.12+, [uv](https://astral.sh/uv/), and node 22+.

put every key in the **repo-root** `.env` (copy `.env.example`). one command syncs a scoped `.env` into each app and starts them all:

```bash
cp .env.example .env   # once — fill keys here only
npm run dev            # or: python3 scripts/dev.py
```

| app | local url |
| --- | --- |
| auth ui | http://127.0.0.1:5173 |
| auth api | http://127.0.0.1:8000/docs |
| mailer | http://127.0.0.1:8010/health |
| upload api | http://127.0.0.1:8002/docs |
| classifier | http://127.0.0.1:8003 |

`python3 scripts/sync_env.py` only writes the folder `.env` files. empty root keys are filled from an existing app `.env` so local keys are not dropped. do not commit `.env`. classifier works without a key (offline fallback).

one app at a time still works after a sync (`uv run auth-service`, `uv run upload-api`, `uv run classify "…"`).

## env

keys go in the repo-root `.env` (copy `.env.example`). `npm run sync-env` writes a scoped `.env` into each app.

## what each task proves

**auth.** passwords stored only as bcrypt hashes. register sends a verification email via nodemailer. login returns a jwt only after that inbox is confirmed (`403` until then). `/profile` requires `Authorization: Bearer`. duplicate email is `409`. the ui keeps the token in `sessionStorage` and fetches `/profile` once per session.

**file upload.** multipart `POST /uploads`. size cap is `413`. type is sniffed from magic bytes, so a pdf renamed to `.png` is `415`. stored names are uuids; download paths are sanitized.

**ticket classifier.** prompt → gemini or openai → json → allowlist. illegal categories are rejected. empty input never hits the model. concurrent same-text requests share one in-flight call. other calls wait on a thread + file lock and get `429` if the wait budget is exceeded. one retry, then a keyword fallback.

## production

each app is its own vercel project. apis set `Cache-Control: no-store`. sqlite and upload storage on vercel live under `/tmp` unless `MONGO_URI` is set (then auth users and upload bytes persist). env values on vercel are set through the cli or dashboard — this repo only ships placeholders.

| app | production url |
| --- | --- |
| auth api | https://manusmriti-auth-api.vercel.app |
| auth ui | https://manusmriti-auth-ui.vercel.app |
| auth mailer (nodemailer) | https://manusmriti-mail-api.vercel.app |
| upload api | https://manusmriti-upload-api.vercel.app |
| ticket classifier | https://manusmriti-ticket-classifier.vercel.app |

## ports

| app | port |
| --- | ---: |
| auth api | 8000 |
| auth mailer | 8010 |
| upload api | 8002 |
| classifier | 8003 |
| auth ui | 5173 |
