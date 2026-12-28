# Vinirji Chess module — integration

Standalone chess UI for Vinirji. **Demo mode runs with no login.**

## Demo (before wiring into Vinirji)

```bash
cd vinirjichess
npm install   # once
npm run demo  # → http://localhost:3000
```

You land as **Guest Player**. No Firebase, no signup.

## What demo mode does

| Flag | Effect |
|------|--------|
| `NEXT_PUBLIC_DEMO_NO_AUTH=1` | Client skips Firebase; injects guest user |
| `DEMO_NO_AUTH=1` | API accepts `Authorization: Bearer demo` |

Guest profile: `demo-guest` / username `guest`.

## Embed into the existing Vinirji app later

1. Keep this folder as a module (iframe / micro-frontend), or mount routes under `/chess`.
2. Replace demo identity with Vinirji’s session:
   - Client: supply profile from Vinirji user instead of `DEMO_PROFILE` in `src/lib/demoMode.ts` / `AuthContext`.
   - Server: in `src/server/auth.ts`, verify Vinirji JWT where Firebase was.
3. Ship production with demo flags **off**.
4. Theme: `src/app/globals.css` (`--color-brand` blue, white canvas).
5. Assets: `public/logo.png`, `public/mark.svg` — original geometric marks only.

## Out of scope for this demo

Live multiplayer WS, teams/coach against Dynamo, push. Focus: computer play, puzzles, analysis, learn.
