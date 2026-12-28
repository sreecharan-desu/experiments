# vinirjichess — agent index

Chess for students and coaches. Production: https://www.vinirjichess.org  
Stack: Next.js 16 App Router + React 19, Firebase Auth, DynamoDB, Socket.IO live server, browser Stockfish.js 10 WASM.

**Alias:** `@/*` → `./src/*`

Read this file before searching the repo. Jump to the matching row in [Where to change X](#where-to-change-x), then open those files. Do not invent a parallel architecture.

---

## Commands

Local app is often on **3010** (`npx next dev -p 3010`). `npm run dev` defaults to 3000. Live WS is **3001**.

| Task | Command |
|---|---|
| App + local Dynamo | `npm run up` |
| Next only | `npm run dev` |
| Live Socket.IO | `npm run ws` |
| Types | `npm run typecheck` |
| Tests | `npm test` |
| One unit file | `node --import ./tests/register.mjs --test tests/<name>.test.mjs` |

UI, layout, play, or board changes: verify in the browser (not a screenshot-only check).

---

## Hard invariants

Break these and the product feels broken. Details live in `.cursor/rules/`.

1. **Boards stay square.** File/rank labels sit **beside** squares (`BoardCoordShell`), never on them.
2. **Stockfish must always finish.** Search with `go movetime … depth …`. Cap depth at `BEST_MOVE_DEPTH` (12) unless coach/admin analysis. Never unbounded `go depth`. Never burst `setoption` before `uciok`. Opponent worker: `uciok` → `isready` only (no `setoption`). Always fall back to a legal move. Stop the hint worker while the opponent thinks.
3. **Confetti is a finale.** Full burst only when a **run**, **lesson**, **storm**, **game win**, or **daily tactic** finishes — not every correct ply.
4. **Guests never see engine scoring.** `canScoreGame` in `src/server/gameAccess.ts`. Do not dump leader-only data onto public profiles.
5. **No fake player headshots.** Real users: Google/OAuth or stored `photoURL`. Computer seats: Dicebear in `computerOpponents.ts`.
6. **Do not commit** `public/home-hero.png`, `*.pgn`, mate PGN zips, `.env*`, or service-account JSON.
7. **Do not force-push `main`.**

---

## Layers

| Layer | Path | Role |
|---|---|---|
| Pages | `src/app/**/page.tsx` | Routes only. Keep play logic in hooks. |
| API | `src/app/api/**/route.ts` | Next handlers. Auth + `handleRouteError`. |
| UI | `src/components/` | Boards, landing, chrome, `ui/` primitives. |
| Hooks | `src/hooks/` | Game, engine, puzzle, lesson, live socket. |
| Lib | `src/lib/` | Pure chess/domain (personalities, puzzles, lessons, mates, Elo). |
| Server | `src/server/` | Auth, Dynamo repos, services, types. |
| Live WS | `server/*.mjs` | Socket.IO tournament games (port 3001). |
| Public engine | `public/sf-worker.js` → `/sf-engine.js` | Copied from `stockfish.js` on `postinstall`. |
| Tests | `tests/`, `server/*.test.mjs` | `node:test`. `@/` via `tests/register.mjs`. |
| Scripts | `scripts/` | DB, seeds, deploy, PGN import (import into JSON, never ship PGN). |

**Request path:** UI → `apiFetch()` (`src/lib/apiClient.ts`) → route → service → repository → Dynamo.

**Auth:** Firebase (`src/context/AuthContext.tsx`). Bearer ID token on API calls. Roles: `student` (default) / `coach` / `admin` (`src/server/types/User.ts`).

**Errors:** JSON `{ error: string }` + HTTP status. Client unwraps that shape. Do not return HTML error pages from API routes.

---

## Where to change X

| If you are… | Start here |
|---|---|
| Adding a **page** | `src/app/<route>/page.tsx`. If it is a full-board trainer, add the path to `inGame` in `src/components/LayoutContent.tsx`. |
| Changing **look/tokens** | `src/app/globals.css` (`canvas`, `brand` gold, ink). Primitives in `src/components/ui/`. |
| Changing the **board** | `src/components/chess/Board.tsx` + `BoardCoordShell.tsx`. Thumbnails: `BoardThumbnail.tsx`. Review-only: `GroundBoard.tsx`. |
| Computer **strength / style** | `src/lib/computerPersonality.ts`, names/avatars `src/lib/computerOpponents.ts`, ratings `src/lib/constants.ts`. Hook: `src/hooks/useStockfishOpponent.ts`. Page: `src/app/play/computer/page.tsx`. Tests: `tests/computer-personality.test.mjs`, `tests/computer-opponents.test.mjs`. |
| Hints / eval bar | `src/hooks/useStockfish.ts`, depth in `src/lib/constants.ts`. |
| Lesson defender | `src/hooks/useLessonDefender.ts`. |
| **Puzzles** (rush/storm/jet) | Hook `src/hooks/usePuzzleRun.ts`, page `src/app/puzzles/[mode]/page.tsx`, types `src/server/types/Puzzle.ts`, playability `src/lib/puzzles/playable.ts`, service `src/server/services/PuzzleService.ts`. Remount board with `key={puzzleId}`. |
| Daily tactic | `src/app/puzzles/daily/page.tsx`, `src/server/services/DailyTactic.ts`, cron `/api/cron/daily-tactic`. |
| **Lessons** | Data `src/lib/lessons/curriculum.ts`, FEN `src/lib/lessons/generateLesson.ts`, hook `src/hooks/useLessonRunner.ts`, page `src/app/learn/[lessonId]/page.tsx`. Fresh FEN each visit. Confetti only when `completed`. |
| **Mates / lab** | `src/lib/mates/*`, `src/hooks/useMateTrainer.ts`, `src/components/mates/MateTrainerView.tsx`, pages under `src/app/lab/`. Storm scores are **localStorage only**. |
| Coordinates trainer | `src/lib/coordinates.ts`, `src/hooks/useCoordinateTrainer.ts`, `src/components/lab/CoordinatesBoard.tsx`. |
| **Live games** | Client `src/hooks/useGameSocket.ts`, page `src/app/play/live/[gameId]/page.tsx`, server `server/index.mjs` + `server/gameRoom.mjs` + `server/store.mjs`. |
| **Tournaments / Swiss** | `src/lib/swiss.ts`, `src/server/services/TournamentService.ts`, `src/server/repository/TournamentRepository.ts`. |
| **Teams** | `src/server/services/TeamService.ts`, `src/server/repository/TeamRepository.ts`, pages `src/app/teams/`. Team challenges: `TeamPlayRequestService.ts`, `useTeamPlayRequests.ts`, Play section on `teams/[teamId]`. |
| **Profile / ratings** | `src/server/services/UserService.ts`, `PublicProfileService.ts`, `src/lib/eloCalculator.ts`. Guest scoring: `src/server/gameAccess.ts`. |
| **Avatars** | `src/server/playerPhotos.ts`, `src/components/UserAvatar.tsx`, computer Dicebear in `computerOpponents.ts`. |
| **Auth / signup** | `src/context/AuthContext.tsx`, `src/lib/firebase/config.ts`, `src/server/auth.ts`, `src/server/firebaseAdmin.ts`, pages `/login` `/signup`. Password reset email: `POST /api/auth/password-reset` → SES (`src/server/email/`). |
| **Push** | `src/lib/usePushNotifications.ts`, `src/server/services/PushService.ts`, cron `/api/cron/push`. |
| **Homepage** | `src/components/Landing.tsx`, hero CSS `.vjc-home-hero-art` in `globals.css`, tagline `src/components/BrandMark.tsx`. |
| **API auth/errors** | `src/server/auth.ts` (`requireUid` / `requireProfile` / `requireRole` / `handleRouteError`), `src/server/httpError.ts`. |
| **Bug reports / feedback** | Widget `src/components/FeedbackWidget.tsx` (in `LayoutContent`). API `POST /api/feedback`, admin `GET/PATCH /api/admin/feedback`. Repo `FeedbackRepository`, table `FeedbackReports`. Inbox `/admin/feedback`. |
| **Rate limits** | `src/lib/rateLimit.ts`. |
| **Sounds** | `src/lib/moveSound.ts`, `src/hooks/useChessPlySounds.ts`. |

---

## Routes

In-game chrome (hides mobile tab bar): computer, analysis, live, puzzle modes, lesson, lab trainers — regex in `src/components/LayoutContent.tsx`.

| Path | Page |
|---|---|
| `/` | `src/app/page.tsx` → `Landing.tsx` / home dashboard |
| `/play` | Play hub |
| `/play/computer` | Engine game |
| `/play/computer/report/[gameId]` | Post-game report (`GroundBoard`) |
| `/play/analysis` | Analysis board |
| `/play/live/[gameId]` | Tournament / live socket game |
| `/puzzles` | Puzzle hub + leaderboard |
| `/puzzles/[mode]` | `rush` \| `storm` \| `jet` |
| `/puzzles/daily` | Daily tactic |
| `/learn` | Curriculum index |
| `/learn/[lessonId]` | Lesson runner |
| `/lab` | Lab hub |
| `/lab/coordinates` | Coordinate trainer |
| `/lab/mate-in-one` | Mate in one |
| `/lab/mate-in-two` | Mate in two |
| `/lab/vinirji-storm` | Mate storm |
| `/teams`, `/teams/[teamId]` | Teams |
| `/tournaments/[tournamentId]` | Tournament |
| `/coach`, `/admin`, `/admin/feedback` | Staff |
| `/login`, `/signup` | Auth |
| `/profile`, `/[username]` | Own / public profile |
| `/join/[code]` | Invite |

---

## API map

Every authenticated route: `try/catch` + `handleRouteError(err, "context")`. Throw `HttpError` from services.

| Route | Purpose |
|---|---|
| `POST /api/register` | Create profile |
| `GET/PATCH /api/profile`, `POST /api/profile/update` | Own profile |
| `POST /api/profile/rating` | Rating update |
| `GET /api/profile/games` | Own games |
| `GET /api/users/[username]` | Public profile |
| `POST /api/games/save` | Save computer/analysis game |
| `POST /api/games/analyze` | Engine scores (players/admin only) |
| `GET /api/games/public/[gameId]` | Public game |
| `GET /api/puzzles` | Puzzle fetch for a run |
| `GET/POST /api/puzzles/run` | History / record run (server re-scores) |
| `GET /api/puzzles/daily` | Daily tactic |
| `GET /api/puzzles/leaderboard` | Puzzle ladder |
| `POST /api/lessons/generate` | Fresh lesson FEN |
| `POST /api/lessons/progress` | Persist progress |
| `GET/POST /api/teams`, `…/[teamId]`, members, invite, join, database | Teams |
| `GET /api/teams/invite/[code]`, `POST /api/teams/join` | Invites |
| `GET/POST /api/tournaments/[tournamentId]`, enroll, join, rounds | Tournaments |
| `POST /api/internal/tournaments/tick` | Pairing tick |
| `GET /api/lobby` | Lobby presence |
| `GET /api/players/avatars` | Photo batch |
| `GET/POST /api/push` | Web push |
| `GET /api/coach/students` | Coach roster |
| `GET /api/admin/users`, `…/[username]`, `POST /api/admin/set-role` | Admin |
| `POST /api/feedback` | Bug / feedback from signed-in users |
| `GET /api/admin/feedback`, `PATCH …/[reportId]` | Admin feedback inbox |
| `GET /api/cron/push`, `/api/cron/daily-tactic` | Vercel crons (`vercel.json`) |
| `GET /api/health` | Health |
| `POST /api/internal/push` | Internal push |

---

## Feature notes

### Computer play

Named people Level 1–6 (`COMPUTER_OPPONENTS`). Level 1 is local beginner gifts (`intent: "beginner"`, **no engine search**). Stronger levels use the opponent WASM worker. Custom (non-start) positions always use a strong engine.

Two workers on that page: opponent (`useStockfishOpponent`) and hint/eval (`useStockfish`). Stop eval while the opponent is thinking or the engine hangs.

### Puzzles vs mate storm

- **Puzzle rush/storm/jet:** server puzzles + rating. Clock/streak in `usePuzzleRun`; server re-scores so the client cannot fake Elo.
- **Mate storm / vinirji-mark:** packed JSON under `src/lib/mates/`. Scores stay in **localStorage**. Do not mix the two.

### Lessons

Curriculum is data. Do not hardcode positions in the page. `generateLesson.ts` builds a fresh legal FEN per visit.

### Live play

Dev WS: `NEXT_PUBLIC_WS_URL` or `http://localhost:3001`. Prod: `wss://ws.vinirjichess.org`. Client authenticates with a Firebase token. Bots: `server/botPlayer.mjs` (`UserProfile.isBot`).

### Homepage

Large screens: hero `lg:h-[min(32rem,58dvh)]`. Mobile aspect `16/10` is intentional. Tagline in `BrandMark` from `min-[380px]`.

---

## Data (DynamoDB)

Region `ap-south-1`. Wrapper: `src/server/aws/dynamoClient.ts`, `dynamoService.ts`.

| Env | Default table |
|---|---|
| `DDB_USERS_TABLE` | Users |
| `DDB_USERNAMES_TABLE` | Usernames |
| `DDB_GAMES_TABLE` | Games |
| `DDB_TEAMS_TABLE` | Teams |
| `DDB_TEAM_MEMBERS_TABLE` | TeamMembers |
| `DDB_TOURNAMENTS_TABLE` | Tournaments |
| `DDB_TOURNAMENT_ENTRIES_TABLE` | TournamentEntries |
| `DDB_TOURNAMENT_PAIRINGS_TABLE` | TournamentPairings |
| `DDB_LESSONS_TABLE` | LessonProgress |
| `DDB_PUZZLES_TABLE` | Puzzles |
| `DDB_PUZZLE_RUNS_TABLE` | PuzzleRuns |
| `DDB_PUSH_SUBSCRIPTIONS_TABLE` | PushSubscriptions |
| `DDB_PUSH_DISPATCHES_TABLE` | PushDispatches |
| `DDB_TEAM_PLAY_REQUESTS_TABLE` | TeamPlayRequests |
| `DDB_FEEDBACK_TABLE` | FeedbackReports |

Create local tables: `npm run db:tables`. Seed: `npm run db:seed`.

---

## Adding a feature

1. **Page** under `src/app/…`. Reuse `PageShell` / `Container` and `src/components/ui`.
2. If it is a full-screen board trainer, extend `inGame` in `LayoutContent.tsx`.
3. **Logic** in a hook (`src/hooks/`). **Pure rules** in `src/lib/`. Do not put Dynamo or Firebase Admin in client components.
4. Persist: type in `src/server/types/` → repository → service → `route.ts` with `requireProfile`/`requireRole` + `handleRouteError`.
5. Client calls `apiFetch` (not raw `fetch`, unless public and documented).
6. Test the pure logic in `tests/*.test.mjs` (`@/` works via `tests/register.mjs`).
7. `npm run typecheck` and the relevant `npm test` slice.
8. Browser-check the flow and any other surface that reads the same state.

---

## Tests (what covers what)

| File | Covers |
|---|---|
| `tests/computer-personality.test.mjs` | Level gifts, fallbacks, plans |
| `tests/computer-opponents.test.mjs` | Named seats / avatars |
| `tests/puzzles-playable.test.mjs` | Puzzle lines legal |
| `tests/mate-in-one.test.mjs` / `mate-in-two.test.mjs` | Packed mates |
| `tests/coordinates.test.mjs` | Coordinate trainer |
| `tests/gameVerifier.test.mjs` | Saved-game PGN/FEN |
| `tests/setup-position.test.mjs` | Analysis editor |
| `tests/swiss.test.mjs` | Pairings |
| `tests/team-membership.test.mjs` | Roles on a team |
| `tests/lichess-daily.test.mjs` | Daily tactic source |
| `tests/pushSchedule.test.mjs` / `pushCopy.test.mjs` / `countdown.test.mjs` | Push / copy |
| `server/*.test.mjs` | Live rooms, bots, store |
| `tests/*.integration.test.mjs` | Real Dynamo (`npm run test:integration`) |

Validate authored data: `npm run validate:curriculum`, `npm run validate:puzzles`.

---

## Git and deploy

- App: Vercel (`vercel.json`, region `bom1`). WS: Lightsail (`npm run lightsail:deploy`).
- Do not force-push `main`.
- Do not add `public/home-hero.png` unless explicitly asked.
- Do not commit PGN dumps or mate zip files (gitignored).
- Env templates live in README; never commit secrets.

Human-facing deploy notes: `docs/DEPLOYMENT.md` if present. Client scripts under `docs/` are not product source of truth.
