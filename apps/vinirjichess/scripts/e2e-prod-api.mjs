#!/usr/bin/env node
/**
 * Production API E2E — main checkpoint only (no coach-referral / billing PR routes).
 *
 *   npm run e2e:prod:seed   (once, with ALLOW_PROD_E2E_SEED=1)
 *   npm run e2e:prod
 *   ALLOW_PROD_E2E_CLEANUP=1 npm run e2e:prod:cleanup   (after runs — keeps accounts)
 */
import {
  CHECKPOINT,
  LESSON_IDS,
  api,
  appBase,
  wsBase,
  configureProdTarget,
  firebaseSignIn,
  loadCredentials,
  scholarMateMoves,
  sleep,
  stubGameAnalysis,
} from "./lib/e2e-prod-shared.mjs";

import {
  finishLesson,
  verifyDailyTactic,
  verifyPuzzleSolution,
} from "./lib/e2e-solvers.mjs";

configureProdTarget();

const PUZZLE_BATCHES = Math.min(10, Math.max(1, Number(process.env.E2E_PUZZLE_BATCHES || 5)));
const PUZZLE_BATCH_DELAY_MS = 7_000;
const results = [];
const state = {
  teamId: null,
  inviteCode: null,
  tournamentId: null,
  gameId: null,
};

function pass(name, detail = "") {
  results.push({ name, ok: true, detail });
  console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ""}`);
}

function fail(name, detail = "") {
  results.push({ name, ok: false, detail });
  console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
}

function assertOk(res, name, { allow = [] } = {}) {
  if (res.ok || allow.includes(res.status)) {
    pass(name, res.ok ? "" : `status ${res.status} allowed`);
    return true;
  }
  fail(name, `${res.status} ${res.json?.error ?? JSON.stringify(res.json).slice(0, 120)}`);
  return false;
}

function userCreds(creds, key) {
  const row = creds.users.find((u) => u.key === key);
  if (!row) throw new Error(`Missing seeded user: ${key}`);
  return row;
}

async function signInAll(creds) {
  const tokens = {};
  for (const row of creds.users) {
    const session = await firebaseSignIn(row.email, creds.password);
    tokens[row.key] = session.idToken;
    if (session.uid !== row.uid) {
      fail(`uid match ${row.key}`, `expected ${row.uid}, got ${session.uid}`);
    } else {
      pass(`login ${row.key}`, row.username);
    }
  }
  return tokens;
}

async function testPublic() {
  console.log("\n— Public routes —");
  assertOk(await api("/api/health"), "GET /api/health");

  const daily = await api("/api/puzzles/daily");
  if (assertOk(daily, "GET /api/puzzles/daily")) {
    const check = verifyDailyTactic(daily.json);
    if (check.ok) pass("daily tactic line replays", daily.json?.theme ?? "ok");
    else fail("daily tactic line", check.error);
  }

  assertOk(await api("/api/lobby"), "GET /api/lobby");
}

async function fetchPuzzlePool(token) {
  const byId = new Map();
  for (let batch = 0; batch < PUZZLE_BATCHES; batch += 1) {
    const res = await api("/api/puzzles?count=60", { token });
    if (!assertOk(res, `GET /api/puzzles batch ${batch + 1}/${PUZZLE_BATCHES}`)) {
      return null;
    }
    for (const puzzle of res.json?.puzzles ?? []) {
      byId.set(puzzle.puzzleId, puzzle);
    }
    if (batch + 1 < PUZZLE_BATCHES) {
      console.log(`  … waiting ${PUZZLE_BATCH_DELAY_MS / 1000}s before next puzzle batch`);
      await sleep(PUZZLE_BATCH_DELAY_MS);
    }
  }
  return [...byId.values()];
}

async function testSolveAllPuzzles(token) {
  console.log(`\n— Solve every puzzle (${PUZZLE_BATCHES} batches, max 60 each) —`);
  const puzzles = await fetchPuzzlePool(token);
  if (!puzzles?.length) return;

  pass("puzzle pool size", `${puzzles.length} unique puzzles`);

  const verified = [];
  const badPuzzles = [];
  for (const puzzle of puzzles) {
    const check = verifyPuzzleSolution(puzzle);
    if (!check.ok) badPuzzles.push({ id: puzzle.puzzleId, error: check.error });
    else verified.push(puzzle);
  }

  if (badPuzzles.length) {
    for (const bad of badPuzzles.slice(0, 8)) {
      fail(`puzzle ${bad.id}`, bad.error);
    }
    if (badPuzzles.length > 8) {
      fail("puzzle validation", `${badPuzzles.length - 8} more invalid puzzles`);
    }
    return;
  }

  pass("puzzle solutions verified", `${verified.length}/${puzzles.length} lines legal and winning`);

  const runResults = verified.map((p) => ({ puzzleId: p.puzzleId, solved: true }));
  const durationMs = Math.min(1_200_000, Math.max(60_000, verified.length * 4_000));

  for (const mode of ["rush", "storm", "jet"]) {
    assertOk(
      await api("/api/puzzles/run", {
        token,
        method: "POST",
        body: { mode, durationMs, results: runResults },
      }),
      `POST /api/puzzles/run (${mode}, ${verified.length} solved)`,
    );
  }

  assertOk(await api("/api/puzzles/run", { token }), "GET /api/puzzles/run history");
  assertOk(await api("/api/puzzles/leaderboard?mode=rush", { token }), "GET /api/puzzles/leaderboard");
}

async function testFinishAllLessons(token) {
  console.log("\n— Finish every lesson (generate + step-through) —");

  for (const lessonId of LESSON_IDS) {
    const gen = await api(`/api/lessons/generate?id=${lessonId}`, { token });
    if (!assertOk(gen, `GET /api/lessons/generate (${lessonId})`)) return;

    const lesson = gen.json?.lesson;
    if (!lesson?.steps?.length) {
      fail(`lesson ${lessonId}`, "empty steps");
      return;
    }

    const done = finishLesson(lesson);
    if (!done.ok) {
      fail(`lesson ${lessonId} walkthrough`, done.error);
      return;
    }
    pass(`lesson ${lessonId} completable`, `${done.steps} steps, ${done.mistakes} mistakes`);

    assertOk(
      await api("/api/lessons/progress", {
        token,
        method: "POST",
        body: { lessonId, mistakes: done.mistakes },
      }),
      `POST /api/lessons/progress (${lessonId})`,
    );
  }

  const progress = await api("/api/lessons/progress", { token });
  if (assertOk(progress, "GET /api/lessons/progress")) {
    const n = progress.json?.progress?.length ?? 0;
    if (n < LESSON_IDS.length) fail("lesson progress count", `${n}/${LESSON_IDS.length}`);
    else pass("all lessons marked complete", `${n}`);
  }
}

async function testCoachSetup(tokens) {
  const token = tokens.coach;
  console.log("\n— Coach — team + tournament —");

  const create = await api("/api/teams", {
    token,
    method: "POST",
    body: {
      name: `E2E ${CHECKPOINT} Team`,
      description: "Automated API E2E — safe to delete",
    },
  });
  if (!assertOk(create, "POST /api/teams")) return;

  state.teamId = create.json?.team?.teamId;
  state.inviteCode = create.json?.team?.inviteCode;
  pass("team created", `${state.teamId} code=${state.inviteCode}`);

  const startsAt = new Date(Date.now() + 15_000).toISOString();
  const tCreate = await api(`/api/teams/${state.teamId}/tournaments`, {
    token,
    method: "POST",
    body: {
      name: `E2E ${CHECKPOINT} Swiss`,
      description: "One-round smoke",
      startsAt,
      initial: 180_000,
      increment: 0,
      totalRounds: 1,
      maxPlayers: 16,
      roundIntervalMs: 2_000,
    },
  });
  if (assertOk(tCreate, "POST /api/teams/[teamId]/tournaments")) {
    state.tournamentId = tCreate.json?.tournament?.tournamentId;
    pass("tournament created", state.tournamentId);
  }

  const database = await api(`/api/teams/${state.teamId}/database`, { token });
  assertOk(database, "GET /api/teams/[teamId]/database (coach)");
}

async function testPlayerCore(tokens, creds, key) {
  const token = tokens[key];
  const row = userCreds(creds, key);
  console.log(`\n— ${key} — profile + games —`);

  assertOk(await api("/api/profile", { token }), "GET /api/profile");

  if (key === "player1") {
    await testSolveAllPuzzles(token);
    await testFinishAllLessons(token);
  }

  if (key === "player1") {
    state.gameId = `game_${Date.now()}_${row.uid}`;
    assertOk(
      await api("/api/games/save", {
        token,
        method: "POST",
        body: {
          gameId: state.gameId,
          moves: scholarMateMoves(),
          result: { result: "white", reason: "Checkmate" },
          opponentLevel: 1,
          playerColor: "white",
          hintsUsed: 0,
          timeControl: { initial: 600_000, increment: 0 },
        },
      }),
      "POST /api/games/save",
    );

    assertOk(await api("/api/profile/games", { token }), "GET /api/profile/games");
    assertOk(await api(`/api/games/public/${state.gameId}`, { token }), "GET /api/games/public/[gameId]");
    assertOk(
      await api("/api/games/analyze", {
        token,
        method: "POST",
        body: { gameId: state.gameId, analysis: stubGameAnalysis() },
      }),
      "POST /api/games/analyze",
    );
  }

  assertOk(await api(`/api/users/${row.username}`, { token }), "GET /api/users/[username]");
  assertOk(await api(`/api/players/avatars?uids=${row.uid}`, { token }), "GET /api/players/avatars");
  assertOk(await api("/api/teams", { token }), "GET /api/teams");
}

async function testTeamJoin(tokens, key) {
  const token = tokens[key];
  console.log(`\n— ${key} — team join —`);
  if (!state.inviteCode) {
    fail(`${key} team join`, "no invite code");
    return;
  }
  assertOk(
    await api("/api/teams/join", {
      token,
      method: "POST",
      body: { inviteCode: state.inviteCode },
    }),
    `POST /api/teams/join (${key})`,
    { allow: [200, 201] },
  );
  assertOk(await api(`/api/teams/invite/${state.inviteCode}`, { token }), "GET /api/teams/invite/[code]");
  if (state.teamId) {
    assertOk(await api(`/api/teams/${state.teamId}`, { token }), `GET /api/teams/[teamId] (${key})`);
  }
}

async function testCoachApprovals(tokens, creds) {
  const token = tokens.coach;
  console.log("\n— Coach — approve members —");
  if (!state.teamId) return;

  for (const key of ["player1", "player2"]) {
    const uid = userCreds(creds, key).uid;
    assertOk(
      await api(`/api/teams/${state.teamId}/members/${uid}/approve`, {
        token,
        method: "POST",
        body: {},
      }),
      `POST approve ${key}`,
      { allow: [200, 409] },
    );
  }

  const tList = await api(`/api/teams/${state.teamId}/tournaments`, { token });
  assertOk(tList, "GET /api/teams/[teamId]/tournaments");
}

async function testTournamentJoin(tokens, key) {
  const token = tokens[key];
  if (!state.tournamentId) return;
  console.log(`\n— ${key} — tournament join —`);
  assertOk(
    await api(`/api/tournaments/${state.tournamentId}/join`, {
      token,
      method: "POST",
      body: {},
    }),
    `POST /api/tournaments/join (${key})`,
    { allow: [201, 409] },
  );
  assertOk(await api(`/api/tournaments/${state.tournamentId}`, { token }), `GET /api/tournaments/[id] (${key})`);
  const pairings = (await api(`/api/tournaments/${state.tournamentId}`, { token })).json?.pairings;
  if (Array.isArray(pairings)) pass(`tournament pairings visible (${key})`, `${pairings.length}`);
}

async function testTournamentTick(creds) {
  console.log("\n— Tournament advance —");
  if (!state.tournamentId) {
    fail("tournament tick", "no tournament id");
    return;
  }

  console.log("  … waiting 18s for tournament start window");
  await sleep(18_000);

  const secret = process.env.CRON_SECRET?.trim() || process.env.WS_INTERNAL_SECRET?.trim();
  if (!secret) {
    fail("tournament tick", "CRON_SECRET not set locally");
    return;
  }

  assertOk(
    await api("/api/internal/tournaments/tick", { method: "POST", token: secret }),
    "POST /api/internal/tournaments/tick",
  );

  await sleep(3_000);

  const player = userCreds(creds, "player1");
  const session = await firebaseSignIn(player.email, creds.password);
  const tGet = await api(`/api/tournaments/${state.tournamentId}`, { token: session.idToken });
  if (assertOk(tGet, "GET tournament after tick")) {
    const round = tGet.json?.tournament?.currentRound ?? 0;
    const pairings = tGet.json?.pairings ?? [];
    if (round >= 1 && pairings.length > 0) {
      pass("tournament paired", `round ${round}, ${pairings.length} boards`);
    } else {
      fail("tournament paired", `round=${round}, pairings=${pairings.length}`);
    }
  }
}

async function testAdmin(tokens) {
  const token = tokens.admin;
  console.log("\n— Admin —");
  assertOk(await api("/api/coach/students", { token }), "GET /api/coach/students");
  assertOk(await api("/api/admin/users?limit=20", { token }), "GET /api/admin/users");
  assertOk(await api("/api/admin/users/e2eplay1cp", { token }), "GET /api/admin/users/[username]");
}

async function testWsHealth() {
  console.log("\n— Live server health —");
  const ws = wsBase();
  try {
    const res = await fetch(`${ws}/health`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) pass("WS /health", ws);
    else fail("WS /health", `${res.status}`);
  } catch (err) {
    fail("WS /health", err.message);
  }
}

async function main() {
  console.log(`\nVinirji Chess production API E2E`);
  console.log(`App: ${appBase()}`);
  console.log(`Checkpoint: ${CHECKPOINT} (excludes PR referral/billing routes)\n`);

  const creds = loadCredentials();
  const tokens = await signInAll(creds);

  await testPublic();
  await testCoachSetup(tokens);
  await testPlayerCore(tokens, creds, "player1");
  await testPlayerCore(tokens, creds, "player2");
  await testTeamJoin(tokens, "player1");
  await testTeamJoin(tokens, "player2");
  await testCoachApprovals(tokens, creds);
  await testTournamentJoin(tokens, "player1");
  await testTournamentJoin(tokens, "player2");
  await testTournamentTick(creds);
  await testAdmin(tokens);
  await testWsHealth();

  const failed = results.filter((r) => !r.ok);
  console.log("\n══════════════════════════════════════");
  console.log(
    failed.length === 0
      ? "✅ ALL CHECKS PASSED — system healthy at this checkpoint"
      : `❌ ${failed.length} CHECK(S) FAILED`,
  );
  console.log(`Total: ${results.length} | Passed: ${results.length - failed.length}`);
  if (failed.length) {
    console.log("\nFailures:");
    for (const f of failed) console.log(`  • ${f.name}: ${f.detail}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
