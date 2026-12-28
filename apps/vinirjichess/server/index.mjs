/**
 * Vinirji Chess live game server.
 *
 * Handles real-time tournament games over Socket.IO. Every connection is
 * authenticated with a Firebase ID token, and only players entered in the
 * tournament may sit at a board; only that team's members (and site admins)
 * may watch.
 *
 * Run locally: node --env-file=../.env.local server/index.mjs
 */
import { createServer } from "http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import admin from "firebase-admin";
import { readFileSync } from "fs";
import { GameRoom } from "./gameRoom.mjs";
import {
  expireStalePairings,
  getPairingByGameId,
  isEntrant,
  getGame,
  canWatch,
  canWatchTeamFriendly,
  canAccessTeamLobby,
  getTeamFriendlyGame,
  friendlyGameToPairing,
  listUnfinishedPairings,
  savedGameMatchesPairing,
} from "./store.mjs";
import {
  isLoadTestGameId,
  isLoadTestUid,
  loadTestPairing,
} from "./loadTest.mjs";

const PORT = Number(process.env.WS_PORT || 3001);
const ORIGINS = (process.env.WS_ALLOWED_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  }
  const path =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./firebase-service-account.json";
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

const serviceAccount = loadServiceAccount();
admin.initializeApp({
  ...(serviceAccount && { credential: admin.credential.cert(serviceAccount) }),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
});

const app = express();
app.use(cors({ origin: ORIGINS }));
app.use(express.json({ limit: "32kb" }));

/** @type {Map<string, GameRoom>} */
const rooms = new Map();

/** uid -> Set(socketId). Any authenticated live connection counts as online. */
const socketsByUid = new Map();

function trackOnline(uid, socketId) {
  if (!uid || !socketId) return;
  let set = socketsByUid.get(uid);
  if (!set) {
    set = new Set();
    socketsByUid.set(uid, set);
  }
  set.add(socketId);
}

function untrackOnline(uid, socketId) {
  if (!uid || !socketId) return;
  const set = socketsByUid.get(uid);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) socketsByUid.delete(uid);
}

function isUidOnline(uid) {
  return (socketsByUid.get(uid)?.size ?? 0) > 0;
}

function onlineAmong(userIds) {
  const out = [];
  for (const id of userIds || []) {
    if (typeof id === "string" && id && isUidOnline(id)) out.push(id);
  }
  return out;
}


function emitToUsers(uids, event, payload) {
  const list = Array.isArray(uids) ? uids : [];
  for (const uid of list) {
    const set = socketsByUid.get(uid);
    if (!set) continue;
    for (const sock of set) {
      try {
        sock.emit(event, payload);
      } catch (err) {
        console.error("[ws] emitToUsers", err);
      }
    }
  }
}

function broadcastTeamPresence(teamId, online) {
  if (!teamId) return;
  io.to(`team:${teamId}`).emit("team:presence", { teamId, online });
}

function presenceForTeamRoom(teamId) {
  const room = io.sockets.adapter.rooms.get(`team:${teamId}`);
  if (!room) return [];
  const online = [];
  for (const socketId of room) {
    const s = io.sockets.sockets.get(socketId);
    const uid = s?.data?.uid;
    if (uid && !online.includes(uid)) online.push(uid);
  }
  return online;
}


const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: ORIGINS, methods: ["GET", "POST"] },
  pingTimeout: 25_000,
  pingInterval: 10_000,
  connectTimeout: 20_000,
  maxHttpBufferSize: 1e6,
  perMessageDeflate: false,
  httpCompression: false,
});

const MEMORY_WARN_RSS = 1.2 * 1024 * 1024 * 1024;

app.get("/health", (_req, res) => {
  const mem = process.memoryUsage();
  const memoryWarn = mem.rss > MEMORY_WARN_RSS;
  if (memoryWarn) {
    console.warn(`[health] rss ${Math.round(mem.rss / 1024 / 1024)}MB over 1.2GB`);
  }
  res.json({
    ok: true,
    rooms: rooms.size,
    players: io.engine.clientsCount,
    uptime: process.uptime(),
    rss: mem.rss,
    heapUsed: mem.heapUsed,
    memoryWarn,
  });
});

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  // Anonymous spectators may connect without a token. They can never sit a
  // seat (colorOf(null) matches nothing) and are limited to watching
  // tournament broadcasts — team-friendly games stay members-only.
  if (!token) {
    socket.data.uid = null;
    socket.data.anonymous = true;
    return next();
  }
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
  const uid = socket.handshake.auth?.uid;
  if (secret && token === `loadtest:${secret}` && isLoadTestUid(uid)) {
    socket.data.uid = uid;
    socket.data.loadTest = true;
    return next();
  }
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    socket.data.uid = decoded.uid;
    next();
  } catch {
    next(new Error("Invalid auth token"));
  }
});

/** Dynamo game rows use white/black — normalize to the live socket shape. */
function finishedSnapshot(finished, pairing) {
  const whiteUid = finished.white?.id ?? pairing?.whiteUserId ?? "";
  const blackUid = finished.black?.id ?? pairing?.blackUserId ?? "";
  const whiteBot = String(whiteUid).startsWith("bot_");
  const blackBot = String(blackUid).startsWith("bot_");
  const moves = (finished.moves ?? []).map((m) => ({
    san: m.san,
    from: m.from,
    to: m.to,
    promotion: m.promotion,
  }));
  const timeControl = finished.timeControl ??
    pairing?.timeControl ?? { initial: 600_000, increment: 0 };

  return {
    gameId: finished.gameId,
    status: "finished",
    fen:
      finished.fen ??
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    pgn: finished.pgn ?? "",
    moves,
    turn: "white",
    clocks: { white: 0, black: 0 },
    timeControl,
    result: finished.result,
    drawOfferFrom: null,
    players: {
      white: {
        uid: whiteUid,
        username: finished.white?.name ?? pairing?.whiteUsername ?? "White",
        connected: whiteBot,
        isBot: whiteBot,
      },
      black: {
        uid: blackUid,
        username: finished.black?.name ?? pairing?.blackUsername ?? "Black",
        connected: blackBot,
        isBot: blackBot,
      },
    },
    tournamentId: finished.tournamentId ?? pairing?.tournamentId,
    round: finished.round ?? pairing?.round,
    boardNumber: pairing?.boardNumber,
    firstMoveEndsAt: null,
    noShowEndsAt: null,
    gone: { white: null, black: null },
  };
}

function roomMatchesPairing(room, pairing) {
  return (
    room.pairing?.round === pairing.round &&
    room.players.white.uid === pairing.whiteUserId &&
    room.players.black.uid === pairing.blackUserId
  );
}

/** Loads an existing room, or builds one from the tournament pairing or team friendly seed. */
async function resolveRoom(gameId) {
  if (isLoadTestGameId(gameId)) return rooms.get(gameId) || null;

  let pairing = await getPairingByGameId(gameId);
  let teamId;

  if (!pairing) {
    const friendly = await getTeamFriendlyGame(gameId);
    if (!friendly) return null;
    pairing = friendlyGameToPairing(friendly);
    teamId = friendly.teamId;
  }

  const cached = rooms.get(gameId);
  if (cached && !roomMatchesPairing(cached, pairing)) {
    cached.dispose();
    rooms.delete(gameId);
  }

  let finished = await getGame(gameId);
  if (finished && finished.status !== "finished" && finished.kind === "team_friendly") {
    finished = null;
  }
  if (finished && !savedGameMatchesPairing(finished, pairing)) {
    finished = null;
  }

  if (finished) {
    return {
      finished,
      tournamentId: pairing.tournamentId,
      pairing,
      teamId: teamId ?? pairing.teamId,
    };
  }

  const existing = rooms.get(gameId);
  if (existing) return existing;

  const timeControl = pairing.timeControl ?? {
    initial: Number(process.env.WS_DEFAULT_INITIAL_MS || 600_000),
    increment: Number(process.env.WS_DEFAULT_INCREMENT_MS || 0),
  };

  const room = new GameRoom({ io, gameId, pairing, timeControl });
  rooms.set(gameId, room);
  return room;
}

function allowInternalWake(req) {
  if (process.env.DDB_ENDPOINT) return true;
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET;
  if (!secret) return false;
  return req.headers.authorization === `Bearer ${secret}`;
}

async function wakeGame(gameId) {
  const resolved = await resolveRoom(gameId);
  if (!resolved || resolved.finished) return;
  await resolved.seatBots();
  if (resolved.status === "active") resolved.scheduleBotMove();
}

async function mapPool(items, limit, fn) {
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const item = items[i];
      i += 1;
      await fn(item);
    }
  }
  const n = Math.min(limit, items.length);
  if (n === 0) return;
  await Promise.all(Array.from({ length: n }, () => worker()));
}

let pollingBots = false;

async function tickTournaments() {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
  try {
    const res = await fetch(`${base}/api/internal/tournaments/tick`, {
      method: "POST",
      headers: secret ? { Authorization: `Bearer ${secret}` } : {},
    });
    if (!res.ok) {
      const text = await res.text();
      console.error("[tournament] tick failed", res.status, text.slice(0, 200));
    }
  } catch (err) {
    console.error("[tournament] tick", err);
  }
}

async function pollBotGames() {
  if (pollingBots) return;
  pollingBots = true;
  try {
    let open = [];
    try {
      const result = await expireStalePairings();
      open = result.open;
      if (result.expired > 0) console.log(`[bots] expired ${result.expired} stale pairing(s)`);
    } catch (err) {
      console.error("[bots] expire stale pairings", err);
      try {
        open = await listUnfinishedPairings();
      } catch (scanErr) {
        console.error("[bots] pairing query failed", scanErr);
        return;
      }
    }

    void tickTournaments();
    const toWake = [];
    for (const pairing of open) {
      if (!pairing.gameId) continue;
      const existing = rooms.get(pairing.gameId);
      if (existing?.status === "finished") continue;
      if (existing) {
        if (existing.status === "active") existing.scheduleBotMove();
        continue;
      }
      toWake.push(pairing.gameId);
    }
    await mapPool(toWake, 16, async (id) => {
      try {
        await wakeGame(id);
      } catch (err) {
        console.error(`[bots] wake ${id}`, err);
      }
    });
  } finally {
    pollingBots = false;
  }
}


app.get("/games/:gameId/snapshot", (req, res) => {
  const gameId = String(req.params.gameId || "");
  if (!gameId) return res.status(400).json({ error: "gameId required" });
  const room = rooms.get(gameId);
  if (!room) {
    return res.status(404).json({ error: "not in memory", gameId });
  }
  const snap = room.snapshot();
  return res.json({
    gameId,
    fen: snap.fen,
    status: snap.status,
    white: snap.white,
    black: snap.black,
    clocks: snap.clocks,
  });
});



app.post("/internal/play-challenge", (req, res) => {
  if (!allowInternalWake(req)) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const teamId = String(req.body?.teamId ?? "").trim();
  const requestId = String(req.body?.requestId ?? "").trim();
  const kind = String(req.body?.kind ?? "direct").trim() === "open" ? "open" : "direct";
  const fromUsername = String(req.body?.fromUsername ?? "").trim();
  const playerIds = Array.isArray(req.body?.playerIds)
    ? req.body.playerIds.filter((id) => typeof id === "string" && id.trim())
    : [];
  if (!teamId || !requestId || !playerIds.length) {
    return res.status(400).json({ error: "teamId, requestId, playerIds required" });
  }
  const payload = {
    teamId,
    requestId,
    kind,
    fromUsername,
    timeControl: req.body?.timeControl ?? null,
    at: Date.now(),
  };
  emitToUsers(playerIds, "play:challenge", payload);
  io.to(`team:${teamId}`).emit("team:changed", { teamId, kind: "play", at: Date.now() });
  res.json({ ok: true, n: playerIds.length });
});

app.post("/internal/play-ready", (req, res) => {
  if (!allowInternalWake(req)) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const gameId = String(req.body?.gameId ?? "").trim();
  const teamId = String(req.body?.teamId ?? "").trim();
  const accepterUsername = String(req.body?.accepterUsername ?? "").trim();
  const playerIds = Array.isArray(req.body?.playerIds)
    ? req.body.playerIds.filter((id) => typeof id === "string" && id.trim())
    : [];
  if (!gameId || !playerIds.length) {
    return res.status(400).json({ error: "gameId and playerIds required" });
  }
  const payload = {
    gameId,
    teamId,
    accepterUsername,
    at: Date.now(),
  };
  emitToUsers(playerIds, "play:ready", payload);
  if (teamId) {
    io.to(`team:${teamId}`).emit("team:changed", { teamId, kind: "play", at: Date.now() });
  }
  res.json({ ok: true, n: playerIds.length });
});

app.post("/internal/team-event", (req, res) => {
  if (!allowInternalWake(req)) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const teamId = String(req.body?.teamId ?? "").trim();
  const kind = String(req.body?.kind ?? "team").trim() || "team";
  if (!teamId) return res.status(400).json({ error: "teamId required" });
  io.to(`team:${teamId}`).emit("team:changed", { teamId, kind, at: Date.now() });
  res.json({ ok: true });
});

app.post("/internal/wake", (req, res) => {
  if (!allowInternalWake(req)) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const ids = Array.isArray(req.body?.gameIds) ? req.body.gameIds.filter((id) => typeof id === "string") : [];
  void mapPool(ids, 16, (id) => wakeGame(id).catch((err) => console.error("[bots] wake", err)));
  res.json({ ok: true, n: ids.length });
});

app.post("/internal/load-test/start", (req, res) => {
  if (!allowInternalWake(req)) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const boards = Math.min(200, Math.max(1, Number(req.body?.boards) || 50));
  const gameIds = [];
  for (let i = 1; i <= boards; i += 1) {
    const pairing = loadTestPairing(i);
    const existing = rooms.get(pairing.gameId);
    if (existing) {
      existing.dispose();
      rooms.delete(pairing.gameId);
    }
    rooms.set(
      pairing.gameId,
      new GameRoom({
        io,
        gameId: pairing.gameId,
        pairing,
        timeControl: pairing.timeControl,
      }),
    );
    gameIds.push(pairing.gameId);
  }
  res.json({ ok: true, boards, gameIds, rooms: rooms.size });
});

app.post("/internal/load-test/stop", (req, res) => {
  if (!allowInternalWake(req)) {
    return res.status(401).json({ error: "unauthorized" });
  }
  let stopped = 0;
  for (const [id, room] of rooms) {
    if (!isLoadTestGameId(id)) continue;
    room.dispose();
    rooms.delete(id);
    stopped += 1;
  }
  res.json({ ok: true, stopped, rooms: rooms.size });
});

io.on("connection", (socket) => {
  const { uid } = socket.data;
  if (uid) trackOnline(uid, socket.id);

  socket.on("game:join", async ({ gameId } = {}, ack) => {
    if (typeof gameId !== "string" || !gameId) {
      return ack?.({ error: "A game id is required." });
    }

    let resolved;
    try {
      resolved = await resolveRoom(gameId);
    } catch (err) {
      console.error("[join] lookup failed", err);
      return ack?.({ error: "Could not load that game." });
    }

    if (!resolved) return ack?.({ error: "Game not found." });

    if (resolved.finished) {
      if (resolved.pairing?.teamFriendly) {
        if (!uid) {
          return ack?.({ error: "Sign in to view this team game." });
        }
        const canSee = await canWatchTeamFriendly(uid, resolved.pairing.teamId);
        if (!canSee) {
          return ack?.({ error: "This game is only visible to this team." });
        }
      }
      return ack?.({
        state: finishedSnapshot(resolved.finished, resolved.pairing),
        role: "spectator",
      });
    }
    // (Fall through for live games below — tournament games are public to
    // watch, team-friendly games check membership at the spectate branch.)

    const room = resolved;
    const color = room.colorOf(uid);
    const teamFriendly = room.pairing?.teamFriendly === true;

    if (color) {
      if (!room.ephemeral && !teamFriendly) {
        const entered = await isEntrant(room.pairing.tournamentId, uid);
        if (!entered) {
          return ack?.({ error: "You have not joined this tournament." });
        }
      }
      socket.data.gameId = gameId;
      socket.join(gameId);
      room.addPlayer(color, socket);
      room.broadcast("game:presence", { color, connected: true });
      void room.seatBots();
      ack?.({ state: room.snapshot(), role: "player", color });
      return;
    }

    // Tournament broadcasts are public: anyone (including anonymous
    // visitors) may spectate. Team-friendly games stay members-only.
    if (teamFriendly) {
      if (!uid) {
        return ack?.({ error: "Sign in to join this team game." });
      }
      if (!(await canWatchTeamFriendly(uid, room.pairing.teamId))) {
        return ack?.({ error: "This game is only visible to this team." });
      }
    }

    socket.data.gameId = gameId;
    socket.join(gameId);
    void room.seatBots().then(() => socket.emit("game:state", room.snapshot()));
    ack?.({ state: room.snapshot(), role: "spectator" });
  });

  socket.on("game:move", ({ gameId, from, to, promotion } = {}, ack) => {
    const room = rooms.get(gameId);
    if (!room) return ack?.({ error: "Game not found." });
    if (!room.colorOf(uid)) return ack?.({ error: "You are not playing this game." });

    const error = room.applyMove(uid, { from, to, promotion });
    if (error) {
      // Resync the client so a rejected move cannot desync the board.
      socket.emit("game:state", room.snapshot());
      return ack?.({ error });
    }
    ack?.({ ok: true });
  });

  socket.on("game:resign", ({ gameId } = {}) => {
    const room = rooms.get(gameId);
    if (!room?.colorOf(uid)) return;
    room.resign(uid);
  });

  socket.on("game:offerDraw", ({ gameId } = {}) => {
    const room = rooms.get(gameId);
    if (!room?.colorOf(uid)) return;
    room.offerDraw(uid);
  });

  socket.on("game:respondDraw", ({ gameId, accept } = {}) => {
    const room = rooms.get(gameId);
    if (!room?.colorOf(uid)) return;
    room.respondToDraw(uid, Boolean(accept));
  });

  socket.on("game:claim", ({ gameId } = {}, ack) => {
    const room = rooms.get(gameId);
    if (!room) return ack?.({ error: "Game not found." });
    if (!room.colorOf(uid)) return ack?.({ error: "You are not playing this game." });
    const error = room.claim(uid);
    if (error) return ack?.({ error });
    ack?.({ ok: true });
  });

  socket.on("game:sync", async ({ gameId } = {}, ack) => {
    const room = rooms.get(gameId);
    if (!room) return ack?.({ error: "Game not found." });
    if (room.pairing?.teamFriendly === true && !room.colorOf(uid)) {
      if (!uid) {
        return ack?.({ error: "Sign in to view this team game." });
      }
      const canSee = await canWatchTeamFriendly(uid, room.pairing.teamId);
      if (!canSee) {
        return ack?.({ error: "This game is only visible to this team." });
      }
    }
    ack?.({ state: room.snapshot() });
  });

  socket.on("team:subscribe", async ({ teamId } = {}, ack) => {
    const id = String(teamId ?? "").trim();
    if (!uid) return ack?.({ error: "Sign in required." });
    if (!id) return ack?.({ error: "Missing team." });
    try {
      const ok = await canAccessTeamLobby(uid, id);
      if (!ok) return ack?.({ error: "You are not on this team." });
      socket.join(`team:${id}`);
      const prev = socket.data.teamRooms;
      if (prev instanceof Set) prev.add(id);
      else socket.data.teamRooms = new Set([id]);
      const online = presenceForTeamRoom(id);
      // Lobby snapshot — clients also query with full roster UIDs for site-wide online.
      ack?.({ ok: true, online });
      broadcastTeamPresence(id, online);
    } catch (err) {
      console.error("[team:subscribe]", err);
      ack?.({ error: "Could not join team lobby." });
    }
  });

  socket.on("team:unsubscribe", ({ teamId } = {}) => {
    const id = String(teamId ?? "").trim();
    if (!id) return;
    socket.leave(`team:${id}`);
    socket.data.teamRooms?.delete?.(id);
    broadcastTeamPresence(id, presenceForTeamRoom(id));
  });

  /** Public online check — any connected client may ask about a short UID list. */
  socket.on("presence:query", ({ userIds } = {}, ack) => {
    const ids = Array.isArray(userIds) ? userIds.map(String).filter(Boolean).slice(0, 50) : [];
    ack?.({ online: onlineAmong(ids) });
  });

    /** Which of these UIDs currently have any live-server socket (lobby or board). */
  socket.on("team:presence:query", async ({ teamId, userIds } = {}, ack) => {
    const id = String(teamId ?? "").trim();
    if (!uid) return ack?.({ error: "Sign in required." });
    if (!id) return ack?.({ error: "Missing team." });
    try {
      const ok = await canAccessTeamLobby(uid, id);
      if (!ok) return ack?.({ error: "You are not on this team." });
      const ids = Array.isArray(userIds) ? userIds.map(String).filter(Boolean).slice(0, 200) : [];
      ack?.({ online: onlineAmong(ids) });
    } catch (err) {
      console.error("[team:presence:query]", err);
      ack?.({ error: "Could not load presence." });
    }
  });

  socket.on("disconnect", () => {
    const room = rooms.get(socket.data.gameId);
    room?.removeSocket(socket.id);
    const teamRooms = socket.data.teamRooms;
    untrackOnline(uid, socket.id);
    if (teamRooms instanceof Set) {
      for (const id of teamRooms) {
        broadcastTeamPresence(id, presenceForTeamRoom(id));
      }
    }
  });
});

/** Drop finished rooms so a long-running process does not leak memory. */
setInterval(() => {
  for (const [gameId, room] of rooms) {
    const empty = io.sockets.adapter.rooms.get(gameId)?.size ?? 0;
    if (room.status === "finished" && empty === 0) {
      room.dispose();
      rooms.delete(gameId);
    }
  }
}, 60_000).unref();

httpServer.maxConnections = 4_000;
httpServer.listen(PORT, () => {
  console.log(`Vinirji Chess live server listening on :${PORT}`);
  console.log(`Allowed origins: ${ORIGINS.join(", ")}`);
  void pollBotGames();
  setInterval(pollBotGames, 4_000).unref();
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    for (const room of rooms.values()) room.dispose();
    httpServer.close(() => process.exit(0));
  });
}

process.on("unhandledRejection", (err) => {
  console.error("[ws] unhandledRejection", err);
});
process.on("uncaughtException", (err) => {
  console.error("[ws] uncaughtException", err);
});
