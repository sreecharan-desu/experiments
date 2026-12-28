/**
 * Sit real Socket.IO boards on the live server, play a move each side,
 * then tear the rooms down. Does not write Dynamo rows.
 *
 *   npm run load:boards
 *
 * Optional: LOAD_BOARDS (default 200), LOAD_BOARDS_WS, RSS_LIMIT_MB.
 */
import { io } from "socket.io-client";

const WS = (process.env.LOAD_BOARDS_WS || process.env.NEXT_PUBLIC_WS_URL || "http://127.0.0.1:3001").replace(
  /\/$/,
  "",
);
const SECRET = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
const BOARDS = Math.min(200, Math.max(1, Number(process.env.LOAD_BOARDS || 200)));
const RSS_LIMIT = (Number(process.env.RSS_LIMIT_MB) || 1200) * 1024 * 1024;

async function json(url, { method = "GET", body, timeoutMs = 15_000 } = {}) {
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
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text.slice(0, 200) };
    }
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

function connect(uid) {
  return new Promise((resolve, reject) => {
    const socket = io(WS, {
      transports: ["websocket"],
      auth: { token: `loadtest:${SECRET}`, uid },
      reconnection: false,
      timeout: 20_000,
    });
    const timer = setTimeout(() => {
      socket.disconnect();
      reject(new Error(`timeout ${uid}`));
    }, 20_000);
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
    const timer = setTimeout(() => resolve({ error: "ack timeout" }), 8_000);
    socket.emit(event, payload, (res) => {
      clearTimeout(timer);
      resolve(res || {});
    });
  });
}

async function playBoard(i, track) {
  const white = await connect(`loadtest_w_${i}`);
  track(white);
  const black = await connect(`loadtest_b_${i}`);
  track(black);
  const wJoin = await ack(white, "game:join", { gameId: `loadtest_${i}` });
  const bJoin = await ack(black, "game:join", { gameId: `loadtest_${i}` });
  if (wJoin.error || bJoin.error) {
    throw new Error(`join board ${i}: ${wJoin.error || bJoin.error}`);
  }
  if (wJoin.role !== "player" || bJoin.role !== "player") {
    throw new Error(`board ${i} did not seat both players`);
  }
  const wMove = await ack(white, "game:move", { gameId: `loadtest_${i}`, from: "e2", to: "e4" });
  if (wMove.error) throw new Error(`board ${i} e2e4: ${wMove.error}`);
  const bMove = await ack(black, "game:move", { gameId: `loadtest_${i}`, from: "e7", to: "e5" });
  if (bMove.error) throw new Error(`board ${i} e7e5: ${bMove.error}`);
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
  console.error("[load-boards] Need WS_INTERNAL_SECRET or CRON_SECRET");
  process.exit(1);
}

const sockets = [];
let failed = "";
try {
  const health0 = await json(`${WS}/health`);
  if (!health0.ok) throw new Error(`health failed ${health0.status}`);
  console.log(
    `[load-boards] start rooms=${health0.data?.rooms} players=${health0.data?.players} rss=${Math.round((health0.data?.rss || 0) / 1024 / 1024)}MB`,
  );

  const started = await json(`${WS}/internal/load-test/start`, {
    method: "POST",
    body: { boards: BOARDS },
  });
  if (!started.ok) throw new Error(`start failed ${started.status} ${JSON.stringify(started.data)}`);
  console.log(`[load-boards] created ${started.data?.boards} in-memory boards`);

  await mapPool(BOARDS, 16, (i) => playBoard(i, (socket) => sockets.push(socket)));

  const mid = await json(`${WS}/health`);
  const rss = Number(mid.data?.rss) || 0;
  console.log(
    `[load-boards] seated ${BOARDS} boards players=${mid.data?.players} rooms=${mid.data?.rooms} rss=${Math.round(rss / 1024 / 1024)}MB warn=${mid.data?.memoryWarn}`,
  );
  if (!mid.ok) throw new Error("health failed under load");
  if (Number(mid.data?.rooms) < BOARDS) {
    throw new Error(`expected ≥${BOARDS} rooms, got ${mid.data?.rooms}`);
  }
  if (rss > RSS_LIMIT || mid.data?.memoryWarn) throw new Error(`rss ${rss} over limit`);
  if (Number(mid.data?.players) < BOARDS * 2) {
    throw new Error(`expected ≥${BOARDS * 2} sockets, got ${mid.data?.players}`);
  }
} catch (err) {
  failed = err instanceof Error ? err.message : String(err);
  console.error(`[load-boards] ${failed}`);
} finally {
  for (const socket of sockets) socket.disconnect();
  const stopped = await json(`${WS}/internal/load-test/stop`, { method: "POST" });
  console.log(`[load-boards] stopped ${stopped.data?.stopped ?? "?"} load-test rooms`);
}

const health1 = await json(`${WS}/health`);
console.log(
  `[load-boards] end rooms=${health1.data?.rooms} players=${health1.data?.players} rss=${Math.round((health1.data?.rss || 0) / 1024 / 1024)}MB`,
);
if (failed) process.exit(1);
console.log(`[load-boards] ok — ${BOARDS} concurrent boards on ${WS}`);
