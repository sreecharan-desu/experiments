# Vinisport UBR Demo Video

Slow walkthrough recorded at **1920×1080** (desktop).

## Files

| File | Description |
|------|-------------|
| `vinisport-ubr-demo.mp4` | **Main demo** — H.264, plays everywhere |
| `vinisport-ubr-demo.webm` | Source recording from Playwright |

## What the video shows (~70s)

1. Player session (`bdp01@gmail.com`)
2. Upcoming events list (SIGN UP / CHECK IN / WITHDRAW)
3. **NWBA Fixed Partner** — participants table, partners, waiting list
4. Past events list
5. **Renton Rotary** — round matches, court cards, standings
6. Admin session (`vinirjisportsadmin@gmail.com`)
7. **Cambridge Beginner** — Close Registration → matches generated
8. Back to events list

## Re-record

```bash
# Terminal 1 — backend
cd backend && node server.js

# Terminal 2 — frontend (must use localhost for CORS)
cd frontend && npm run dev

# Terminal 3 — seed + record
cd backend && node scripts/seed-ubr-demo.js
cd .. && node scripts/record-demo.mjs
```

Output lands in this folder.
