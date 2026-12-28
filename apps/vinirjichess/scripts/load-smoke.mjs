/**
 * Capacity smoke: WS /health memory, a socket handshake herd, and a burst of
 * public Next routes (stand-in for hall GETs, which need a Firebase session).
 *
 *   npm run load:smoke
 *
 * Optional: LOAD_SMOKE_TOKEN (Firebase ID token) + LOAD_SMOKE_GAME_ID to join
 * real boards. Without them, sockets only prove the handshake herd stays cheap.
 */
import { io } from "socket.io-client";

const WS = (process.env.NEXT_PUBLIC_WS_URL || "http://127.0.0.1:3001").replace(/\/$/, "");
const APP = (process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const RSS_LIMIT = 1.2 * 1024 * 1024 * 1024;
const SOCKETS = Math.min(80, Math.max(8, Number(process.env.LOAD_SMOKE_SOCKETS || 20)));
const HALL_CONCURRENCY = 50;
const HALL_MS = Math.max(5_000, Number(process.env.LOAD_SMOKE_HALL_MS || 30_000));

async function getJson(url, { timeoutMs = 8000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    const text = await res.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      body = { raw: text.slice(0, 200) };
    }
    return { ok: res.ok, status: res.status, body, ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

function p95(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
}

async function burst(url, n) {
  const results = await Promise.all(
    Array.from({ length: n }, () => getJson(url, { timeoutMs: 12_000 })),
  );
  return {
    ok: results.filter((r) => r.ok).length,
    n,
    elapsed: Math.max(...results.map((r) => r.ms)),
    p95: p95(results.map((r) => r.ms)),
  };
}

async function sustained(url, concurrency, durationMs) {
  const latencies = [];
  let ok = 0;
  const end = Date.now() + durationMs;
  async function worker() {
    while (Date.now() < end) {
      const result = await getJson(url, { timeoutMs: 12_000 });
      latencies.push(result.ms);
      if (result.ok) ok += 1;
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return { ok, n: latencies.length, p95: p95(latencies) };
}

function connectOne() {
  return new Promise((resolve) => {
    const socket = io(WS, {
      transports: ["websocket"],
      auth: { token: process.env.LOAD_SMOKE_TOKEN || "smoke" },
      reconnection: false,
      timeout: 4_000,
    });
    const finish = (status) => {
      if (socket.connected && process.env.LOAD_SMOKE_GAME_ID) {
        socket.emit("game:join", { gameId: process.env.LOAD_SMOKE_GAME_ID });
      }
      resolve({ status, socket });
    };
    socket.on("connect", () => finish("ok"));
    socket.on("connect_error", () => finish("auth"));
    setTimeout(() => finish("timeout"), 5_000);
  });
}

async function socketHerd(n) {
  const results = await Promise.all(Array.from({ length: n }, () => connectOne()));
  const health = await getJson(`${WS}/health`);
  for (const row of results) row.socket.disconnect();
  return {
    connected: results.filter((r) => r.status === "ok").length,
    attempted: n,
    health,
  };
}

const health = await getJson(`${WS}/health`);
if (!health.ok) {
  console.error(`[load-smoke] WS health failed ${health.status}`, health.body);
  process.exit(1);
}

const rss = Number(health.body?.rss) || 0;
const heap = Number(health.body?.heapUsed) || 0;
console.log(
  `[load-smoke] ws rooms=${health.body?.rooms ?? "?"} players=${health.body?.players ?? "?"} rss=${Math.round(rss / 1024 / 1024)}MB heap=${Math.round(heap / 1024 / 1024)}MB warn=${health.body?.memoryWarn ?? false}`,
);
if (!rss) {
  console.error("[load-smoke] WS /health did not report rss — restart the live server with the new health payload");
  process.exit(1);
}
if (rss > RSS_LIMIT || health.body?.memoryWarn) {
  console.error(`[load-smoke] rss ${rss} over ${RSS_LIMIT}`);
  process.exit(1);
}

const herd = await socketHerd(SOCKETS);
console.log(
  `[load-smoke] sockets connected=${herd.connected}/${herd.attempted} rss=${Math.round((Number(herd.health.body?.rss) || 0) / 1024 / 1024)}MB`,
);
if ((Number(herd.health.body?.rss) || 0) > RSS_LIMIT) {
  console.error("[load-smoke] rss rose above 1.2GB during the socket herd");
  process.exit(1);
}

const appHealth = await burst(`${APP}/api/health`, 20);
console.log(
  `[load-smoke] /api/health ${appHealth.ok}/${appHealth.n} p95=${appHealth.p95}ms`,
);

const lobby = await burst(`${APP}/api/lobby`, HALL_CONCURRENCY);
console.log(`[load-smoke] /api/lobby burst ${lobby.ok}/${lobby.n} p95=${lobby.p95}ms`);

const hall = await sustained(`${APP}/api/lobby`, HALL_CONCURRENCY, HALL_MS);
console.log(
  `[load-smoke] /api/lobby ${HALL_CONCURRENCY}×${Math.round(HALL_MS / 1000)}s ok=${hall.ok}/${hall.n} p95=${hall.p95}ms`,
);

const daily = await getJson(`${APP}/api/puzzles/daily`);
console.log(
  `[load-smoke] daily tactic ${daily.ok ? daily.body?.theme ?? "ok" : daily.status}`,
);

if (appHealth.ok < 18 || lobby.ok < 40 || hall.ok < hall.n * 0.8 || !daily.ok) {
  console.error("[load-smoke] public routes did not stay healthy under burst");
  process.exit(1);
}

console.log("[load-smoke] ok");
