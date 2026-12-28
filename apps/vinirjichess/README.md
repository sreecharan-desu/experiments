# vinirjichess

chess module for vinirji: play against bots, puzzles, lessons and analysis.

## features

- guest demo mode with no login, or firebase email / google login
- puzzles and saved games in dynamodb (local or aws)
- optional live multiplayer over socket.io (`server/`)
- swiss pairing, push notifications, curriculum and puzzle validators with tests

## stack

next.js 16 · react 19 · tailwind css 4 · three.js · firebase · dynamodb · socket.io · typescript

## run locally

needs node 20+. dynamodb local needs java 17+.

```bash
cp .env.example .env.local      # keep DEMO_NO_AUTH=1 for the guest demo
npm install
npm run up                      # dynamodb local + tables + next
npm run demo                    # http://localhost:3000, guest session
npm run ws                      # optional live server
npm test
```

aws deploy (dynamodb tables, lightsail socket server): see [INTEGRATION.md](INTEGRATION.md) and `docs/`.

## env

copy `.env.example` to `.env.local`. login mode needs `AUTH_SECRET`, the `NEXT_PUBLIC_FIREBASE_*` keys and `FIREBASE_SERVICE_ACCOUNT_PATH`. never commit the service account json.
