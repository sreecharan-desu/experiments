#!/usr/bin/env node
/**
 * Production tournament-day load: 1 coach + 50 students.
 * Seed → team join → approve → enroll → pair → sit boards → resign finish → tick.
 *
 *   E2E_PASSWORD=... ALLOW_PROD_E2E_SEED=1 npm run load:tournament-day-50
 *
 * Optional:
 *   TD50_PLAYERS=50          (default 50)
 *   TD50_ROUNDS=1            (default 1)
 *   TD50_SKIP_SEED=1         reuse scripts/.e2e-td50-credentials.json
 *   TD50_CLEANUP=1           delete team/tournament/games after (keeps Firebase users)
 *   TD50_DELETE_USERS=1      with CLEANUP, also delete Firebase+Dynamo users
 *   RSS_LIMIT_MB=1200
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import admin from "firebase-admin";
import { io } from "socket.io-client";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  api,
  appBase,
  configureProdTarget,
  firebaseSignIn,
  loadServiceAccount,
  sleep,
  wsBase,
} from "./lib/e2e-prod-shared.mjs";

configureProdTarget();

const ROOT = dirname(fileURLToPath(import.meta.url));
const CRED_PATH = join(ROOT, ".e2e-td50-credentials.json");
const TAG = "td50";
const TEAM_PREFIX = `E2E TD50 Team`;
const PLAYERS = Math.min(
  400,
  Math.max(2, Number(process.env.TD50_PLAYERS || 50)),
);
const ROUNDS = Math.min(5, Math.max(1, Number(process.env.TD50_ROUNDS || 1)));
const PASSWORD = process.env.E2E_PASSWORD;
const RSS_LIMIT = (Number(process.env.RSS_LIMIT_MB) || 1200) * 1024 * 1024;
const WS = wsBase();
const APP = appBase();

if (process.env.E2E_TARGET !== "prod" && process.env.DDB_ENDPOINT) {
  console.error("Refusing: DDB_ENDPOINT set (local Dynamo). Use E2E_TARGET=prod.");
  process.exit(1);
}

const stats = {
  seeded: 0,
  joined: 0,
  approved: 0,
  enrolled: 0,
  boards: 0,
  finished: 0,
  errors: [],
  timings: {},
};

function mark(label) {
  const t = Date.now();
  return () => {
    stats.timings[label] = Date.now() - t;
  };
}

function fail(step, err) {
  const msg = err?.message || String(err);
  stats.errors.push({ step, msg });
  console.error(`✗ ${step}: ${msg}`);
}

async function mapPool(items, limit, fn) {
  const list = [...items];
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (i < list.length) {
      const idx = i++;
      await fn(list[idx], idx);
    }
  });
  await Promise.all(workers);
}

function buildSeedList() {
  const users = [
    {
      key: "coach",
      email: `e2e.${TAG}.coach@vinirjichess.org`,
      username: `e2e${TAG}coach`,
      name: "E2E TD50 Coach",
      role: "coach",
    },
  ];
  for (let n = 1; n <= PLAYERS; n++) {
    const id = String(n).padStart(2, "0");
    users.push({
      key: `p${id}`,
      email: `e2e.${TAG}.p${id}@vinirjichess.org`,
      username: `e2e${TAG}p${id}`,
      name: `E2E TD50 P${id}`,
      role: "student",
    });
  }
  return users;
}

async function seedUsers(seeds) {
  if (process.env.ALLOW_PROD_E2E_SEED !== "1" && process.env.TD50_SKIP_SEED !== "1") {
    throw new Error("Set ALLOW_PROD_E2E_SEED=1 (or TD50_SKIP_SEED=1 with existing creds)");
  }
  if (!PASSWORD) {
    throw new Error("Set E2E_PASSWORD (password for the seeded E2E users)");
  }

  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    throw new Error("AWS credentials required for production DynamoDB");
  }

  if (!admin.apps.length) {
    admin.initializeApp({ credential: admin.credential.cert(loadServiceAccount()) });
  }
  const doc = DynamoDBDocumentClient.from(
    new DynamoDBClient({ region: process.env.AWS_REGION || "ap-south-1" }),
  );
  const usersTable = process.env.DDB_USERS_TABLE || "Users";
  const usernamesTable = process.env.DDB_USERNAMES_TABLE || "Usernames";

  const seeded = [];
  for (const seed of seeds) {
    let user;
    try {
      user = await admin.auth().getUserByEmail(seed.email);
      await admin.auth().updateUser(user.uid, {
        password: PASSWORD,
        displayName: seed.name,
        emailVerified: true,
      });
      console.log(`↻ ${seed.email}`);
    } catch {
      user = await admin.auth().createUser({
        email: seed.email,
        password: PASSWORD,
        displayName: seed.name,
        emailVerified: true,
      });
      console.log(`✓ ${seed.email}`);
      await sleep(80);
    }

    const profile = {
      uid: user.uid,
      username: seed.username,
      email: seed.email,
      name: seed.name,
      age: 16,
      gender: "prefer-not-to-say",
      organisation: "Vinirji Chess E2E TD50",
      role: seed.role,
      ratings: { bullet: 1200, blitz: 1200, rapid: 1200, classical: 1200 },
      puzzleRating: 1200,
      createdAt: new Date().toISOString(),
    };
    await doc.send(new PutCommand({ TableName: usersTable, Item: profile }));
    await doc.send(
      new PutCommand({
        TableName: usernamesTable,
        Item: { username: seed.username, uid: user.uid },
      }),
    );
    seeded.push({
      key: seed.key,
      email: seed.email,
      username: seed.username,
      uid: user.uid,
      role: seed.role,
      password: PASSWORD,
    });
    stats.seeded += 1;
  }

  const payload = {
    tag: TAG,
    players: PLAYERS,
    seededAt: new Date().toISOString(),
    password: PASSWORD,
    users: seeded,
  };
  writeFileSync(CRED_PATH, JSON.stringify(payload, null, 2));
  console.log(`Credentials → ${CRED_PATH}`);
  return payload;
}

function loadCreds() {
  if (!existsSync(CRED_PATH)) {
    throw new Error(`Missing ${CRED_PATH}. Run with ALLOW_PROD_E2E_SEED=1 first.`);
  }
  return JSON.parse(readFileSync(CRED_PATH, "utf8"));
}

async function signInAll(creds) {
  const tokens = {};
  const done = mark("signIn");
  await mapPool(creds.users, 8, async (u) => {
    try {
      const session = await firebaseSignIn(u.email, u.password || PASSWORD);
      tokens[u.key] = {
        idToken: session.idToken,
        uid: session.uid || u.uid,
        username: u.username,
        email: u.email,
        role: u.role,
      };
    } catch (err) {
      fail(`signIn ${u.key}`, err);
    }
  });
  done();
  console.log(`Signed in ${Object.keys(tokens).length}/${creds.users.length}`);
  return tokens;
}

async function health() {
  const secret = process.env.CRON_SECRET?.trim() || process.env.WS_INTERNAL_SECRET?.trim();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(`${WS}/health`, {
      headers: secret ? { Authorization: `Bearer ${secret}` } : {},
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

function connectWs(idToken, uid) {
  return new Promise((resolve, reject) => {
    const socket = io(WS, {
      transports: ["websocket"],
      auth: { token: idToken },
      reconnection: false,
      timeout: 25_000,
    });
    const timer = setTimeout(() => {
      socket.disconnect();
      reject(new Error(`ws timeout uid=${uid}`));
    }, 25_000);
    socket.on("connect", () => {
      clearTimeout(timer);
      resolve(socket);
    });
    socket.on("connect_error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function ack(socket, event, payload, timeoutMs = 12_000) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ error: "ack timeout" }), timeoutMs);
    socket.emit(event, payload, (res) => {
      clearTimeout(timer);
      resolve(res || {});
    });
  });
}

function waitGameOver(socket, timeoutMs = 20_000) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ error: "game:over timeout" }), timeoutMs);
    socket.once("game:over", (payload) => {
      clearTimeout(timer);
      resolve(payload || {});
    });
  });
}

async function finishBoard(pairing, tokensByUid) {
  const white = tokensByUid[pairing.whiteUserId];
  const black = tokensByUid[pairing.blackUserId];
  if (!white || !black) {
    throw new Error(`missing tokens for board ${pairing.boardNumber}`);
  }
  const gameId = pairing.gameId;
  let wSock;
  let bSock;
  try {
    wSock = await connectWs(white.idToken, white.uid);
    bSock = await connectWs(black.idToken, black.uid);
    const overP = waitGameOver(wSock);
    const wJoin = await ack(wSock, "game:join", { gameId });
    const bJoin = await ack(bSock, "game:join", { gameId });
    if (wJoin.error || bJoin.error) {
      throw new Error(`join ${gameId}: ${wJoin.error || bJoin.error}`);
    }
    if (wJoin.role !== "player" || bJoin.role !== "player") {
      throw new Error(
        `seat ${gameId}: white=${wJoin.role} black=${bJoin.role}`,
      );
    }
    wSock.emit("game:resign", { gameId });
    const over = await overP;
    if (over.error) throw new Error(over.error);
    stats.finished += 1;
    return { gameId, result: over.result };
  } finally {
    wSock?.disconnect();
    bSock?.disconnect();
  }
}

async function tick() {
  const secret = process.env.CRON_SECRET?.trim() || process.env.WS_INTERNAL_SECRET?.trim();
  if (!secret) throw new Error("CRON_SECRET not set");
  return api("/api/internal/tournaments/tick", { method: "POST", token: secret });
}

async function cleanupArtifacts(coachToken, teamId, tournamentId, creds) {
  console.log("\n— cleanup —");
  if (tournamentId && coachToken) {
    const cancel = await api(`/api/tournaments/${tournamentId}/rounds`, {
      method: "POST",
      token: coachToken,
      body: { action: "cancel" },
    });
    console.log(`cancel tournament: ${cancel.status}`);
  }
  if (teamId && coachToken) {
    const del = await api(`/api/teams/${teamId}`, {
      method: "DELETE",
      token: coachToken,
    });
    console.log(`delete team: ${del.status}`);
  }

  if (process.env.TD50_DELETE_USERS === "1") {
    if (!admin.apps.length) {
      admin.initializeApp({ credential: admin.credential.cert(loadServiceAccount()) });
    }
    const doc = DynamoDBDocumentClient.from(
      new DynamoDBClient({ region: process.env.AWS_REGION || "ap-south-1" }),
    );
    const usersTable = process.env.DDB_USERS_TABLE || "Users";
    const usernamesTable = process.env.DDB_USERNAMES_TABLE || "Usernames";
    for (const u of creds.users) {
      try {
        await admin.auth().deleteUser(u.uid);
      } catch {
        /* already gone */
      }
      try {
        await doc.send(new DeleteCommand({ TableName: usersTable, Key: { uid: u.uid } }));
        await doc.send(
          new DeleteCommand({ TableName: usernamesTable, Key: { username: u.username } }),
        );
      } catch (err) {
        fail(`delete ${u.username}`, err);
      }
    }
    console.log(`Deleted ${creds.users.length} Firebase/Dynamo users`);
  }
}

async function main() {
  console.log(`\n=== Tournament-day ${PLAYERS} players × ${ROUNDS} round(s) ===`);
  console.log(`APP=${APP}  WS=${WS}\n`);

  let creds;
  if (process.env.TD50_SKIP_SEED === "1") {
    creds = loadCreds();
    console.log(`Reusing ${creds.users.length} users from ${CRED_PATH}`);
  } else {
    const done = mark("seed");
    creds = await seedUsers(buildSeedList());
    done();
  }

  const h0 = await health();
  console.log("health before:", JSON.stringify(h0.data || h0));

  const tokens = await signInAll(creds);
  const coach = tokens.coach;
  if (!coach) throw new Error("coach sign-in failed");

  const players = Object.entries(tokens)
    .filter(([k]) => k !== "coach")
    .map(([, v]) => v);
  if (players.length < PLAYERS) {
    throw new Error(`only ${players.length}/${PLAYERS} players signed in`);
  }

  // — team —
  let done = mark("teamCreate");
  const create = await api("/api/teams", {
    token: coach.idToken,
    method: "POST",
    body: {
      name: `${TEAM_PREFIX} ${new Date().toISOString().slice(0, 16)}`,
      description: "Automated 50-player tournament-day load — safe to delete",
    },
  });
  done();
  if (!create.ok) throw new Error(`team create ${create.status} ${JSON.stringify(create.json)}`);
  const teamId = create.json?.team?.teamId;
  const inviteCode = create.json?.team?.inviteCode;
  console.log(`team ${teamId} invite=${inviteCode}`);

  done = mark("teamJoin");
  await mapPool(players, 10, async (p) => {
    const res = await api("/api/teams/join", {
      token: p.idToken,
      method: "POST",
      body: { inviteCode },
    });
    if (!res.ok && res.status !== 200) {
      fail(`join ${p.username}`, new Error(`${res.status} ${JSON.stringify(res.json)}`));
      return;
    }
    stats.joined += 1;
  });
  done();
  console.log(`joined ${stats.joined}`);

  done = mark("approve");
  const teamGet = await api(`/api/teams/${teamId}`, { token: coach.idToken });
  const pending = teamGet.json?.pendingMembers || [];
  await mapPool(pending, 10, async (m) => {
    const uid = m.userId || m.uid;
    const res = await api(`/api/teams/${teamId}/members/${uid}/approve`, {
      token: coach.idToken,
      method: "POST",
    });
    if (!res.ok) {
      fail(`approve ${uid}`, new Error(`${res.status}`));
      return;
    }
    stats.approved += 1;
  });
  done();
  console.log(`approved ${stats.approved} (pending was ${pending.length})`);

  // — tournament —
  done = mark("tournamentCreate");
  const startsAt = new Date(Date.now() + 20_000).toISOString();
  const tCreate = await api(`/api/teams/${teamId}/tournaments`, {
    token: coach.idToken,
    method: "POST",
    body: {
      name: `E2E TD50 Swiss ${PLAYERS}`,
      description: "50-player tournament-day load",
      startsAt,
      initial: 180_000,
      increment: 0,
      totalRounds: ROUNDS,
      maxPlayers: PLAYERS,
      roundIntervalMs: 3_000,
    },
  });
  done();
  if (!tCreate.ok) {
    throw new Error(`tournament create ${tCreate.status} ${JSON.stringify(tCreate.json)}`);
  }
  const tournamentId = tCreate.json?.tournament?.tournamentId;
  console.log(`tournament ${tournamentId} startsAt=${startsAt}`);

  done = mark("enroll");
  const enroll = await api(`/api/tournaments/${tournamentId}/enroll`, {
    token: coach.idToken,
    method: "POST",
  });
  done();
  if (!enroll.ok) {
    throw new Error(`enroll ${enroll.status} ${JSON.stringify(enroll.json)}`);
  }
  stats.enrolled = enroll.json?.added ?? enroll.json?.joined ?? 0;
  console.log(`enrolled added=${enroll.json?.added} joined=${enroll.json?.joined}`);

  // wait for start + tick
  const waitMs = Math.max(0, new Date(startsAt).getTime() - Date.now()) + 2_000;
  console.log(`waiting ${waitMs}ms for startsAt…`);
  await sleep(waitMs);

  done = mark("pairTick");
  let tickRes = await tick();
  console.log(`tick1 ${tickRes.status}`, tickRes.json);
  // maybeAdvance also runs on GET
  let tGet = await api(`/api/tournaments/${tournamentId}?lite=1`, {
    token: coach.idToken,
  });
  let pairings = (tGet.json?.pairings || []).filter(
    (p) => p.round === (tGet.json?.tournament?.currentRound || 1) && p.gameId && !p.bye,
  );
  // retry tick if still open with no pairings
  for (let i = 0; i < 5 && pairings.length === 0; i++) {
    await sleep(3_000);
    tickRes = await tick();
    tGet = await api(`/api/tournaments/${tournamentId}?lite=1`, {
      token: coach.idToken,
    });
    pairings = (tGet.json?.pairings || []).filter(
      (p) => p.gameId && !p.bye && !p.result,
    );
    console.log(
      `retry ${i + 1}: status=${tGet.json?.tournament?.status} pairings=${pairings.length}`,
    );
  }
  done();
  stats.boards = pairings.length;
  console.log(`live boards to finish: ${pairings.length}`);

  if (pairings.length === 0) {
    throw new Error("no pairings after tick — aborting before WS sit");
  }

  const tokensByUid = {};
  for (const t of Object.values(tokens)) tokensByUid[t.uid] = t;

  done = mark("playResign");
  await mapPool(pairings, 8, async (p) => {
    try {
      await finishBoard(p, tokensByUid);
      process.stdout.write(".");
    } catch (err) {
      fail(`board ${p.boardNumber} ${p.gameId}`, err);
    }
  });
  process.stdout.write("\n");
  done();
  console.log(`finished ${stats.finished}/${pairings.length}`);

  // advance / complete remaining rounds
  done = mark("finishTournament");
  for (let r = 0; r < ROUNDS + 2; r++) {
    await sleep(2_000);
    await tick();
    tGet = await api(`/api/tournaments/${tournamentId}?lite=1`, {
      token: coach.idToken,
    });
    const status = tGet.json?.tournament?.status;
    const round = tGet.json?.tournament?.currentRound;
    const open = (tGet.json?.pairings || []).filter((p) => p.gameId && !p.bye && !p.result);
    console.log(`post status=${status} round=${round} openBoards=${open.length}`);
    if (status === "completed" || status === "cancelled") break;
    if (open.length) {
      await mapPool(open, 8, async (p) => {
        try {
          await finishBoard(p, tokensByUid);
          stats.finished += 1;
        } catch (err) {
          fail(`late board ${p.gameId}`, err);
        }
      });
    }
  }
  done();

  const h1 = await health();
  console.log("health after:", JSON.stringify(h1.data || h1));
  const rss = h1.data?.rss || h1.data?.memory?.rss;
  if (rss && rss > RSS_LIMIT) {
    fail("rss", new Error(`RSS ${rss} > limit ${RSS_LIMIT}`));
  }

  const finalStatus = tGet.json?.tournament?.status;
  const report = {
    ok:
      stats.errors.length === 0 &&
      stats.finished >= Math.floor(PLAYERS / 2) &&
      (finalStatus === "completed" || stats.finished >= pairings.length),
    players: PLAYERS,
    rounds: ROUNDS,
    teamId,
    tournamentId,
    finalStatus,
    stats,
    healthBefore: h0.data || h0,
    healthAfter: h1.data || h1,
  };

  console.log("\n=== REPORT ===");
  console.log(JSON.stringify(report, null, 2));
  writeFileSync(join(ROOT, ".e2e-td50-report.json"), JSON.stringify(report, null, 2));

  if (process.env.TD50_CLEANUP === "1") {
    await cleanupArtifacts(coach.idToken, teamId, tournamentId, creds);
  } else {
    console.log("\nSkip cleanup (set TD50_CLEANUP=1 to remove team/tournament).");
  }

  if (!report.ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
