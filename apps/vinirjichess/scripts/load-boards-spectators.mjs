/**
 * 100 concurrent boards + N anonymous spectators each, play 2 moves, measure health.
 * In-memory loadtest rooms only — no Dynamo.
 */
import { io } from "socket.io-client";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local without printing
const envPath = resolve(process.cwd(), ".env.local");
for (const line of readFileSync(envPath, "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}

const WS = (process.env.LOAD_BOARDS_WS || "https://ws.vinirjichess.org").replace(/\/$/, "");
const SECRET = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
const BOARDS = Math.min(200, Math.max(1, Number(process.env.LOAD_BOARDS || 100)));
const SPECTATORS = Math.min(20, Math.max(0, Number(process.env.LOAD_SPECTATORS || 3)));
const RSS_LIMIT = (Number(process.env.RSS_LIMIT_MB) || 1200) * 1024 * 1024;

async function json(url, { method = "GET", body, timeoutMs = 20_000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${SECRET}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 200) }; }
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

function connect(auth) {
  return new Promise((resolve, reject) => {
    const socket = io(WS, {
      transports: ["websocket"],
      auth,
      reconnection: false,
      timeout: 25_000,
    });
    const timer = setTimeout(() => {
      socket.disconnect();
      reject(new Error(`timeout ${JSON.stringify(auth)}`));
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

function ack(socket, event, payload) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ error: "ack timeout" }), 10_000);
    socket.emit(event, payload, (res) => {
      clearTimeout(timer);
      resolve(res || {});
    });
  });
}

async function mapPool(count, limit, fn) {
  let next = 1;
  async function worker() {
    while (next <= count) {
      const i = next;
      next += 1;
      await fn(i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, count) }, () => worker()));
}

if (!SECRET) {
  console.error("[load] need CRON_SECRET / WS_INTERNAL_SECRET");
  process.exit(1);
}

const sockets = [];
let failed = "";
const joinErrors = [];
const moveErrors = [];
let spectateOk = 0;
let spectateFail = 0;

try {
  const health0 = await json(`${WS}/health`);
  if (!health0.ok) throw new Error(`health failed ${health0.status}`);
  console.log(`[load] start rooms=${health0.data?.rooms} players=${health0.data?.players} rss=${Math.round((health0.data?.rss||0)/1024/1024)}MB`);

  const started = await json(`${WS}/internal/load-test/start`, {
    method: "POST",
    body: { boards: BOARDS },
  });
  if (!started.ok) throw new Error(`start failed ${started.status} ${JSON.stringify(started.data)}`);
  console.log(`[load] created ${started.data?.boards} boards`);

  await mapPool(BOARDS, 12, async (i) => {
    const white = await connect({ token: `loadtest:${SECRET}`, uid: `loadtest_w_${i}` });
    sockets.push(white);
    const black = await connect({ token: `loadtest:${SECRET}`, uid: `loadtest_b_${i}` });
    sockets.push(black);
    const wJoin = await ack(white, "game:join", { gameId: `loadtest_${i}` });
    const bJoin = await ack(black, "game:join", { gameId: `loadtest_${i}` });
    if (wJoin.error || bJoin.error) {
      joinErrors.push(`board ${i}: ${wJoin.error || bJoin.error}`);
      return;
    }
    for (let s = 0; s < SPECTATORS; s += 1) {
      try {
        const spec = await connect({}); // anonymous spectator
        sockets.push(spec);
        const j = await ack(spec, "game:join", { gameId: `loadtest_${i}` });
        if (j.error || j.role !== "spectator") {
          spectateFail += 1;
          joinErrors.push(`spec ${i}/${s}: ${j.error || j.role}`);
        } else {
          spectateOk += 1;
        }
      } catch (e) {
        spectateFail += 1;
        joinErrors.push(`spec ${i}/${s}: ${e.message || e}`);
      }
    }
    const wMove = await ack(white, "game:move", { gameId: `loadtest_${i}`, from: "e2", to: "e4" });
    if (wMove.error) moveErrors.push(`board ${i} e2e4: ${wMove.error}`);
    const bMove = await ack(black, "game:move", { gameId: `loadtest_${i}`, from: "e7", to: "e5" });
    if (bMove.error) moveErrors.push(`board ${i} e7e5: ${bMove.error}`);
  });

  const mid = await json(`${WS}/health`);
  const rss = Number(mid.data?.rss) || 0;
  const expectedMinSockets = BOARDS * 2; // players; spectators also in players count on health
  console.log(JSON.stringify({
    phase: "under_load",
    boards: BOARDS,
    spectatorsPerBoard: SPECTATORS,
    spectateOk,
    spectateFail,
    joinErrorCount: joinErrors.length,
    moveErrorCount: moveErrors.length,
    rooms: mid.data?.rooms,
    players: mid.data?.players,
    rssMB: Math.round(rss / 1024 / 1024),
    memoryWarn: mid.data?.memoryWarn,
    expectedMinPlayers: expectedMinSockets,
  }, null, 2));

  if (!mid.ok) throw new Error("health failed under load");
  if (Number(mid.data?.rooms) < BOARDS) throw new Error(`rooms ${mid.data?.rooms} < ${BOARDS}`);
  if (rss > RSS_LIMIT || mid.data?.memoryWarn) throw new Error(`rss ${rss} over limit`);
  if (joinErrors.length > BOARDS * 0.02) throw new Error(`too many join errors: ${joinErrors.slice(0,5).join("; ")}`);
  if (moveErrors.length > BOARDS * 0.02) throw new Error(`too many move errors: ${moveErrors.slice(0,5).join("; ")}`);
  if (spectateFail > SPECTATORS * BOARDS * 0.05) throw new Error(`spectator failures ${spectateFail}`);
  if (Number(mid.data?.players) < expectedMinSockets) throw new Error(`players ${mid.data?.players} < ${expectedMinSockets}`);
} catch (err) {
  failed = err instanceof Error ? err.message : String(err);
  console.error(`[load] FAIL ${failed}`);
  if (joinErrors.length) console.error("[load] sample join errors", joinErrors.slice(0, 8));
  if (moveErrors.length) console.error("[load] sample move errors", moveErrors.slice(0, 8));
} finally {
  for (const socket of sockets) {
    try { socket.disconnect(); } catch {}
  }
  const stopped = await json(`${WS}/internal/load-test/stop`, { method: "POST" });
  console.log(`[load] stopped ${stopped.data?.stopped ?? "?"} rooms`);
}

const health1 = await json(`${WS}/health`);
console.log(`[load] end rooms=${health1.data?.rooms} players=${health1.data?.players} rss=${Math.round((health1.data?.rss||0)/1024/1024)}MB`);

// App API burst while WS recovers
const APP = "https://www.vinirjichess.org";
const burst = await Promise.all(Array.from({ length: 40 }, async () => {
  const t0 = Date.now();
  try {
    const r = await fetch(`${APP}/api/health`, { cache: "no-store" });
    return { ok: r.ok, ms: Date.now() - t0 };
  } catch {
    return { ok: false, ms: Date.now() - t0 };
  }
}));
const ok = burst.filter((b) => b.ok).length;
const p95 = [...burst.map((b) => b.ms)].sort((a,b)=>a-b)[Math.floor(burst.length*0.95)];
console.log(`[load] app /api/health burst ${ok}/40 p95=${p95}ms`);

if (failed) process.exit(1);
if (ok < 36) process.exit(1);
console.log(`[load] PASS — ${BOARDS} boards × ${SPECTATORS} spectators on ${WS}`);
