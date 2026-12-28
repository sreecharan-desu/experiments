# notification-service-synapstore

Notification service for synapstore. It accepts notifications over HTTP, delivers them to browsers with Server-Sent Events, stores recent history in Redis streams, and can send Web Push when VAPID keys are set.

## Requirements

- Node.js 18 or later
- Redis reachable over TCP

`GET /events` keeps the HTTP response open and holds a Redis pub/sub subscription for each connected client. The Node process must stay running for those connections.

## Environment

Copy `.env.example` to `.env`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `REDIS_URL` | yes for deploy | Redis connection string. Defaults to `redis://localhost:6379` if unset. Include the password when Redis requires one, for example `redis://:change_me@localhost:6379`. |
| `PORT` | no | Listen port. Default `4000`. |
| `ORIGIN_WHITELIST` | no | Comma-separated CORS origins. Default `*`. |
| `VAPID_PUBLIC_KEY` | for Web Push | VAPID public key. |
| `VAPID_PRIVATE_KEY` | for Web Push | VAPID private key. |
| `VAPID_GMAIL` | for Web Push | Contact value passed to Web Push, usually a `mailto:` address. |

Web Push initializes only when all three VAPID variables are set.

`docker compose` also reads `REDIS_PASSWORD` (default `change_me`) for the Redis container. The Node process reads Redis auth from `REDIS_URL` only, so include that password in the URL.

## Run locally

Start Redis first. `docker compose up` starts Redis 7 on port 6379 only. Start the Node service separately with `npm run dev` or `npm start`.

```bash
docker compose up -d
npm install
cp .env.example .env
# If Redis came from compose, set REDIS_URL so it includes the password.
npm run dev               # http://localhost:4000
```

Production build on the same machine:

```bash
npm run build
npm start
```

## Docker

The image compiles TypeScript and runs `node dist/index.js`. Redis is a separate process.

```bash
docker build -t notification-service .
docker run --env-file .env -e REDIS_URL=redis://host.docker.internal:6379 -p 4000:4000 notification-service
```

On Linux, set `REDIS_URL` to a hostname the container can reach.

## Deploy

Run this service on a host that keeps a Node.js process (or the Docker image) alive and can open a TCP connection to Redis, such as a VM, Fly.io, Railway, Render, or ECS.

Set `REDIS_URL` on that host. Set `ORIGIN_WHITELIST` to the browser origins that should call the API. Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_GMAIL` when Web Push should send. `PORT` is optional.

`src/index.ts` calls `app.listen()`, so `GET /events` needs a long-running server process that can hold open SSE connections.

## Layout

- `src/index.ts` — Express app, static files, health check, and SSE route
- `src/api/notifyRoute.ts` — `POST /notify`, `GET /vapid-key`, `POST /subscribe`
- `src/realtime/sseServer.ts` — Server-Sent Events handler for `GET /events`
- `src/redis/` — Redis client, stream publisher, and pub/sub subscriber
- `src/utils/` — notify payload schema and Web Push setup
- `public/` — browser client script and test page

## License

MIT
