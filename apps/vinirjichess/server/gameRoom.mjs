/**
 * Authoritative game room.
 *
 * The server owns the board and both clocks. Clients send move intents and
 * render whatever the server broadcasts back; nothing a client sends is
 * trusted, and time is only ever measured here.
 *
 * Connection rules follow Lichess tournaments:
 *   - clocks start when both players sit
 *   - a missed first move is a no-start win, not an abort
 *   - disconnect never resigns immediately; the player may rejoin
 *   - after a grace period the opponent may claim, then we auto-resign
 */
import { Chess } from "chess.js";
import admin from "firebase-admin";
import {
  autoClaimTimeoutMs,
  disconnectTimeoutMs,
  noShowTimeoutMs,
  timeForFirstMoveMs,
} from "./connectionRules.mjs";
import {
  getGame,
  getUser,
  saveGame,
  savedGameMatchesPairing,
  seatProfile,
  setPairingResult,
  setPairingStarted,
  setUserRating,
} from "./store.mjs";
import { botThinkMs, pickBotMove, skillFromRating } from "./botPlayer.mjs";
import { notifyLive } from "./pushBridge.mjs";
import { broadcastLive } from "./broadcastBridge.mjs";

const K_FACTOR = 32;
/** How often the clock is checked for a flag. */
const TICK_MS = 200;
/** Broadcast a clock sync at most this often to keep traffic sane. */
const SYNC_MS = 1000;
/** Retries for persisting a finished result. A transient Dynamo error must
 * not silently downgrade a played result to a timeout-draw on the leaderboard. */
const PERSIST_ATTEMPTS = 3;
const PERSIST_RETRY_BASE_MS = 750;

async function persistWithRetry(label, persistFn) {
  let lastError;
  for (let attempt = 1; attempt <= PERSIST_ATTEMPTS; attempt += 1) {
    try {
      await persistFn();
      return;
    } catch (err) {
      lastError = err;
      if (attempt < PERSIST_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, PERSIST_RETRY_BASE_MS * attempt));
      }
    }
  }
  console.error(`[game ${label}] could not save result after ${PERSIST_ATTEMPTS} attempts`, lastError);
}

const UNRATED_REASONS = new Set(["abort", "abandoned"]);

function firebaseAuth() {
  try {
    if (admin.apps.length) return admin.auth();
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) return null;
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
    return admin.auth();
  } catch {
    return null;
  }
}

/** One clock loop for every live board — 200 setIntervals would wake the box 1k times/sec. */
const ticking = new Set();
let clockTimer = null;

function armClock() {
  if (clockTimer) return;
  clockTimer = setInterval(() => {
    for (const room of ticking) room.tick();
  }, TICK_MS);
  clockTimer.unref();
}

function disarmClock() {
  if (ticking.size > 0 || !clockTimer) return;
  clearInterval(clockTimer);
  clockTimer = null;
}

function ratingCategory({ initial, increment }) {
  const estimate = initial + increment * 40;
  if (estimate < 3 * 60_000) return "bullet";
  if (estimate < 10 * 60_000) return "blitz";
  if (estimate < 30 * 60_000) return "rapid";
  return "classical";
}

function newRating(playerRating, opponentRating, score) {
  const expected = 1 / (1 + 10 ** ((opponentRating - playerRating) / 400));
  return Math.round(playerRating + K_FACTOR * (score - expected));
}

function pairingIdOf(pairing) {
  return `${pairing.tournamentId}#${pairing.round}#${pairing.boardNumber}`;
}

export class GameRoom {
  constructor({ io, gameId, pairing, timeControl, timeouts }) {
    this.io = io;
    this.gameId = gameId;
    this.pairing = pairing;
    this.timeControl = timeControl;
    this.timeouts = {
      firstMoveMs: timeouts?.firstMoveMs ?? timeForFirstMoveMs(timeControl),
      disconnectMs: timeouts?.disconnectMs ?? disconnectTimeoutMs(timeControl),
      noShowMs: timeouts?.noShowMs ?? noShowTimeoutMs(timeControl),
      autoClaimMs: timeouts?.autoClaimMs ?? autoClaimTimeoutMs(timeControl),
    };

    this.chess = new Chess();
    this.status = "waiting"; // waiting | active | finished
    this.result = null; // { result, reason }

    this.clocks = { white: timeControl.initial, black: timeControl.initial };
    /** Wall-clock ms at which the side to move started thinking. */
    this.turnStartedAt = null;
    this.lastSyncAt = 0;
    this.createdAt = Date.now();
    this.firstSeatedAt = null;

    this.players = {
      white: {
        uid: pairing.whiteUserId,
        username: pairing.whiteUsername,
        connected: false,
        sockets: new Set(),
        goneSince: null,
        isBot: false,
        botSkill: 0.55,
        photoURL: undefined,
      },
      black: {
        uid: pairing.blackUserId,
        username: pairing.blackUsername,
        connected: false,
        sockets: new Set(),
        goneSince: null,
        isBot: false,
        botSkill: 0.55,
        photoURL: undefined,
      },
    };

    this.drawOfferFrom = null;
    this.timer = null;
    this.botTimer = null;
    this.ephemeral = pairing?.ephemeral === true;
    this.startTimer();
    this.hydratePhotos();
  }

  colorOf(uid) {
    if (this.players.white.uid === uid) return "white";
    if (this.players.black.uid === uid) return "black";
    return null;
  }

  other(color) {
    return color === "white" ? "black" : "white";
  }

  turnColor() {
    return this.chess.turn() === "w" ? "white" : "black";
  }

  plyCount() {
    return this.chess.history().length;
  }

  bothPlayersHaveMoved() {
    return this.plyCount() >= 2;
  }

  async hydrateSeat(color) {
    const player = this.players[color];
    if (!player?.uid) return false;
    try {
      const user = await getUser(player.uid);
      const stored =
        typeof user?.photoURL === "string" && user.photoURL.startsWith("https://")
          ? user.photoURL
          : undefined;
      let photo = stored;
      const authApi = firebaseAuth();
      if (authApi) {
        try {
          const rec = await authApi.getUser(player.uid);
          if (typeof rec.photoURL === "string" && rec.photoURL.startsWith("https://")) {
            photo = rec.photoURL;
          }
        } catch {
          /* Auth has no record for bots and local tests */
        }
      }
      if (!photo || photo === player.photoURL) return false;
      player.photoURL = photo;
      return true;
    } catch {
      return false;
    }
  }

  hydratePhotos() {
    void Promise.all([this.hydrateSeat("white"), this.hydrateSeat("black")])
      .then((changed) => {
        if (changed.some(Boolean)) this.broadcastState();
      })
      .catch(() => {
        /* tests and offline hosts have no Users table */
      });
  }

  /** Remaining time with the in-progress turn deducted. */
  liveClocks() {
    const clocks = { ...this.clocks };
    if (this.status === "active" && this.turnStartedAt !== null) {
      const spent = Date.now() - this.turnStartedAt;
      const side = this.turnColor();
      clocks[side] = Math.max(0, clocks[side] - spent);
    }
    return clocks;
  }

  firstMoveEndsAt() {
    if (this.status !== "active" || this.bothPlayersHaveMoved() || this.turnStartedAt === null) {
      return null;
    }
    return this.turnStartedAt + this.timeouts.firstMoveMs;
  }

  waitingAnchorMs() {
    if (this.firstSeatedAt !== null) return this.firstSeatedAt;
    if (this.pairing.pairedAt) return new Date(this.pairing.pairedAt).getTime();
    return this.createdAt;
  }

  noShowEndsAt() {
    if (this.status !== "waiting") return null;
    return this.waitingAnchorMs() + this.timeouts.noShowMs;
  }

  goneSnapshot() {
    const now = Date.now();
    const of = (color) => {
      const since = this.players[color].goneSince;
      if (this.players[color].connected || since === null) return null;
      return {
        since,
        claimAt: since + this.timeouts.disconnectMs,
        autoClaimAt: since + this.timeouts.autoClaimMs,
        claimInMs: Math.max(0, since + this.timeouts.disconnectMs - now),
      };
    };
    return { white: of("white"), black: of("black") };
  }

  snapshot() {
    return {
      gameId: this.gameId,
      status: this.status,
      fen: this.chess.fen(),
      pgn: this.chess.pgn(),
      moves: this.chess.history({ verbose: true }).map((m) => ({
        san: m.san,
        from: m.from,
        to: m.to,
        promotion: m.promotion,
      })),
      turn: this.turnColor(),
      clocks: this.liveClocks(),
      timeControl: this.timeControl,
      result: this.result,
      drawOfferFrom: this.drawOfferFrom,
      players: {
        white: {
          uid: this.players.white.uid,
          username: this.players.white.username,
          connected: this.players.white.connected,
          isBot: this.players.white.isBot,
          ...(this.players.white.photoURL ? { photoURL: this.players.white.photoURL } : {}),
        },
        black: {
          uid: this.players.black.uid,
          username: this.players.black.username,
          connected: this.players.black.connected,
          isBot: this.players.black.isBot,
          ...(this.players.black.photoURL ? { photoURL: this.players.black.photoURL } : {}),
        },
      },
      tournamentId: this.pairing.tournamentId,
      ...(this.pairing.teamFriendly
        ? { teamFriendly: true, teamId: this.pairing.teamId }
        : {}),
      round: this.pairing.round,
      boardNumber: this.pairing.boardNumber,
      firstMoveEndsAt: this.firstMoveEndsAt(),
      noShowEndsAt: this.noShowEndsAt(),
      gone: this.goneSnapshot(),
    };
  }

  broadcast(event, payload) {
    this.io.to(this.gameId).emit(event, payload);
  }

  broadcastState() {
    this.broadcast("game:state", this.snapshot());
  }

  addPlayer(color, socket) {
    const player = this.players[color];
    player.sockets.add(socket.id);
    player.connected = true;
    player.goneSince = null;
    // A human sat in this seat — stop the engine from moving for them.
    player.isBot = false;
    if (this.firstSeatedAt === null) this.firstSeatedAt = Date.now();
    this.maybeStart();
    this.broadcastState();
  }

  removeSocket(socketId) {
    for (const color of ["white", "black"]) {
      const player = this.players[color];
      if (player.sockets.delete(socketId) && player.sockets.size === 0) {
        if (player.isBot) continue;
        player.connected = false;
        player.goneSince = Date.now();
        this.broadcast("game:presence", {
          color,
          connected: false,
          gone: this.goneSnapshot()[color],
        });
        this.broadcastState();
        if (this.status === "active" && !this.ephemeral) {
          const opponent = this.players[this.other(color)];
          if (opponent.uid && !opponent.isBot) {
            notifyLive({
              event: "opponent-left",
              gameId: this.gameId,
              goneUsername: player.username,
              toUserId: opponent.uid,
            });
          }
        }
      }
    }
  }

  /** The clock only starts once both players are actually in the room. */
  maybeStart() {
    if (this.status !== "waiting") return;
    if (!this.players.white.connected || !this.players.black.connected) return;

    this.status = "active";
    this.turnStartedAt = Date.now();
    this.players.white.goneSince = null;
    this.players.black.goneSince = null;
    this.startTimer();
    this.broadcastState();
    void this.markStarted();
    this.scheduleBotMove();
  }

  /**
   * Sit engine seats so bot vs bot (and bot vs human) games start without a
   * browser. A later human join on that colour turns the engine off.
   */
  async seatBots() {
    if (this.ephemeral || this.pairing?.teamFriendly) return;
    const tournamentId = this.pairing.tournamentId;
    for (const color of ["white", "black"]) {
      const player = this.players[color];
      if (player.sockets.size > 0) continue;
      const profile = await seatProfile(tournamentId, player.uid);
      if (!profile.isBot) continue;
      player.isBot = true;
      player.botSkill = skillFromRating(profile.ratings?.rapid ?? profile.rating);
      player.connected = true;
      player.goneSince = null;
      if (this.firstSeatedAt === null) this.firstSeatedAt = Date.now();
    }
    this.maybeStart();
    if (this.status === "waiting") this.broadcastState();
  }

  scheduleBotMove() {
    if (this.botTimer) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    if (this.status !== "active") return;
    const color = this.turnColor();
    if (!this.players[color].isBot) return;
    const delay = botThinkMs(this.players[color].botSkill);
    this.botTimer = setTimeout(() => this.playBotTurn(), delay);
  }

  playBotTurn() {
    if (this.status !== "active") return;
    const color = this.turnColor();
    const player = this.players[color];
    if (!player.isBot) return;
    const move = pickBotMove(this.chess, player.botSkill);
    if (!move) return;
    this.applyMove(player.uid, {
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
  }

  async markStarted() {
    if (this.ephemeral || this.pairing?.teamFriendly) return;
    try {
      await setPairingStarted(pairingIdOf(this.pairing), new Date().toISOString());
    } catch (err) {
      console.error(`[game ${this.gameId}] could not mark pairing started`, err);
    }
  }

  startTimer() {
    if (this.timer) return;
    this.timer = true;
    ticking.add(this);
    armClock();
  }

  stopTimer() {
    if (!this.timer) return;
    this.timer = null;
    ticking.delete(this);
    disarmClock();
  }

  tick() {
    if (this.status === "finished") return;

    if (this.ephemeral) {
      if (this.status !== "active") return;
      const clocks = this.liveClocks();
      const side = this.turnColor();
      if (clocks[side] <= 0) {
        this.clocks[side] = 0;
        void this.finish(this.other(side), "timeout");
      }
      return;
    }

    if (this.status === "waiting") {
      this.checkNoShow();
      return;
    }

    this.checkFirstMove();
    if (this.status !== "active") return;
    this.checkDisconnect();
    if (this.status !== "active") return;

    const clocks = this.liveClocks();
    const side = this.turnColor();

    if (clocks[side] <= 0) {
      this.clocks[side] = 0;
      const winner = this.other(side);
      // A lone king cannot mate, so a flag with insufficient material is a draw.
      const insufficient = this.hasInsufficientMaterial(winner);
      void this.finish(
        insufficient ? "draw" : winner,
        insufficient ? "timeout vs insufficient material" : "timeout",
      );
      return;
    }

    const now = Date.now();
    if (now - this.lastSyncAt >= SYNC_MS) {
      this.lastSyncAt = now;
      this.broadcast("game:clock", {
        clocks,
        turn: side,
        firstMoveEndsAt: this.firstMoveEndsAt(),
        gone: this.goneSnapshot(),
      });
    }
  }

  checkNoShow() {
    if (this.status !== "waiting") return;
    const waited = Date.now() - this.waitingAnchorMs();
    if (waited < this.timeouts.noShowMs) return;

    const whiteIn = this.players.white.connected;
    const blackIn = this.players.black.connected;
    if (whiteIn && !blackIn) {
      void this.finish("white", "no show");
    } else if (blackIn && !whiteIn) {
      void this.finish("black", "no show");
    } else if (!whiteIn && !blackIn) {
      // Team friendlies are woken on accept (no bots to seat). Don't abandon
      // the board before anyone has had a chance to sit after navigating over.
      if (this.pairing?.teamFriendly && this.firstSeatedAt === null) return;
      void this.finish("draw", "abandoned");
    }
  }

  checkFirstMove() {
    if (this.status !== "active" || this.bothPlayersHaveMoved()) return;
    const endsAt = this.firstMoveEndsAt();
    if (endsAt === null || Date.now() < endsAt) return;
    const culprit = this.turnColor();
    void this.finish(this.other(culprit), "no start");
  }

  checkDisconnect() {
    if (this.status !== "active") return;
    const now = Date.now();
    for (const color of ["white", "black"]) {
      const player = this.players[color];
      if (player.connected || player.goneSince === null) continue;
      if (now - player.goneSince >= this.timeouts.autoClaimMs) {
        void this.finish(this.other(color), "disconnect");
        return;
      }
    }
  }

  hasInsufficientMaterial(color) {
    const board = this.chess.board().flat().filter(Boolean);
    const pieces = board
      .filter((p) => (p.color === "w" ? "white" : "black") === color)
      .map((p) => p.type);
    const nonKing = pieces.filter((t) => t !== "k");
    if (nonKing.length === 0) return true;
    return nonKing.length === 1 && (nonKing[0] === "n" || nonKing[0] === "b");
  }

  /**
   * Applies a move if it is legal and it is that player's turn.
   * Returns an error string on rejection, or null on success.
   */
  applyMove(uid, { from, to, promotion }) {
    if (this.status !== "active") return "This game is not in progress.";

    const color = this.colorOf(uid);
    if (!color) return "You are not a player in this game.";
    if (color !== this.turnColor()) return "It is not your turn.";

    const elapsed = Date.now() - this.turnStartedAt;
    const remaining = this.clocks[color] - elapsed;
    if (remaining <= 0) {
      this.clocks[color] = 0;
      void this.finish(this.other(color), "timeout");
      return "Your time ran out.";
    }

    if (!this.bothPlayersHaveMoved() && elapsed >= this.timeouts.firstMoveMs) {
      void this.finish(this.other(color), "no start");
      return "You did not move in time.";
    }

    let move;
    try {
      move = this.chess.move({
        from,
        to,
        ...(promotion ? { promotion } : {}),
      });
    } catch {
      return "Illegal move.";
    }
    if (!move) return "Illegal move.";

    this.clocks[color] = remaining + this.timeControl.increment;
    this.turnStartedAt = Date.now();
    this.drawOfferFrom = null;

    this.broadcast("game:move", {
      move: { san: move.san, from: move.from, to: move.to, promotion: move.promotion },
      fen: this.chess.fen(),
      turn: this.turnColor(),
      clocks: this.liveClocks(),
      check: this.chess.inCheck(),
      firstMoveEndsAt: this.firstMoveEndsAt(),
    });

    // Fire-and-forget broadcast to LiveChessCloud (no-op without credentials).
    broadcastLive({
      event: "move",
      gameId: this.gameId,
      tournamentId: this.pairing.tournamentId,
      round: this.pairing.round,
      boardNumber: this.pairing.boardNumber,
      pgn: this.chess.pgn(),
      fen: this.chess.fen(),
    });

    this.checkGameOver();
    if (this.status === "active") this.scheduleBotMove();
    return null;
  }

  checkGameOver() {
    if (!this.chess.isGameOver()) return;

    if (this.chess.isCheckmate()) {
      // The side that just moved delivered mate.
      const winner = this.other(this.turnColor());
      void this.finish(winner, "checkmate");
    } else if (this.chess.isStalemate()) {
      void this.finish("draw", "stalemate");
    } else if (this.chess.isThreefoldRepetition()) {
      void this.finish("draw", "threefold repetition");
    } else if (this.chess.isInsufficientMaterial()) {
      void this.finish("draw", "insufficient material");
    } else {
      void this.finish("draw", "fifty-move rule");
    }
  }

  resign(uid) {
    const color = this.colorOf(uid);
    if (!color || this.status !== "active") return;
    void this.finish(this.other(color), "resignation");
  }

  /**
   * Opponent claims a win after the Lichess disconnect grace.
   * Returns an error string, or null on success.
   */
  claim(uid) {
    const color = this.colorOf(uid);
    if (!color) return "You are not a player in this game.";
    if (this.status !== "active") return "This game is not in progress.";

    const opponent = this.players[this.other(color)];
    if (opponent.connected || opponent.goneSince === null) {
      return "Your opponent is still connected.";
    }
    if (Date.now() - opponent.goneSince < this.timeouts.disconnectMs) {
      return "Wait a little longer — they can still rejoin.";
    }
    void this.finish(color, "disconnect");
    return null;
  }

  offerDraw(uid) {
    const color = this.colorOf(uid);
    if (!color || this.status !== "active") return;
    if (!this.bothPlayersHaveMoved()) return;
    this.drawOfferFrom = color;
    this.broadcast("game:drawOffer", { from: color });
    const opponent = this.players[this.other(color)];
    if (!this.ephemeral && opponent.uid && !opponent.isBot) {
      notifyLive({
        event: "draw-offer",
        gameId: this.gameId,
        fromUsername: this.players[color].username,
        toUserId: opponent.uid,
      });
    }
  }

  respondToDraw(uid, accept) {
    const color = this.colorOf(uid);
    if (!color || this.status !== "active") return;
    if (!this.drawOfferFrom || this.drawOfferFrom === color) return;

    if (accept) {
      void this.finish("draw", "agreement");
    } else {
      const offerer = this.players[this.drawOfferFrom];
      this.drawOfferFrom = null;
      this.broadcast("game:drawDeclined", { by: color });
      if (!this.ephemeral && offerer?.uid && !offerer.isBot) {
        notifyLive({
          event: "draw-declined",
          gameId: this.gameId,
          byUsername: this.players[color].username,
          toUserId: offerer.uid,
        });
      }
    }
  }

  async finish(result, reason) {
    if (this.status === "finished") return;

    this.status = "finished";
    this.result = { result, reason };
    this.stopTimer();
    if (this.botTimer) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }

    // Freeze the clock at its final value.
    this.clocks = this.liveClocks();
    this.turnStartedAt = null;

    this.broadcast("game:over", {
      result: this.result,
      clocks: this.clocks,
      fen: this.chess.fen(),
      pgn: this.chess.pgn(),
    });

    if (this.ephemeral) return;

    // Final broadcast to LiveChessCloud (no-op without credentials).
    broadcastLive({
      event: "game-over",
      gameId: this.gameId,
      tournamentId: this.pairing.tournamentId,
      round: this.pairing.round,
      boardNumber: this.pairing.boardNumber,
      pgn: this.chess.pgn(),
      fen: this.chess.fen(),
      result,
      reason,
    });

    notifyLive({
      event: "game-over",
      gameId: this.gameId,
      result,
      reason,
      white: { uid: this.players.white.uid, isBot: this.players.white.isBot },
      black: { uid: this.players.black.uid, isBot: this.players.black.isBot },
    });
    // Bounded retry so a transient Dynamo hiccup cannot cost the played result
    // (the leaderboard derives standings from TournamentPairings.result).
    await persistWithRetry(this.gameId, () => this.persist());
  }

  async persist() {
    const existing = await getGame(this.gameId);
    if (existing?.status === "finished" && savedGameMatchesPairing(existing, this.pairing)) {
      return;
    }

    const rated = !UNRATED_REASONS.has(this.result.reason);
    const category = ratingCategory(this.timeControl);
    const [whiteUser, blackUser] = await Promise.all([
      getUser(this.players.white.uid),
      getUser(this.players.black.uid),
    ]);

    const whiteRating = whiteUser?.ratings?.[category] ?? 800;
    const blackRating = blackUser?.ratings?.[category] ?? 800;

    const whiteScore =
      this.result.result === "white" ? 1 : this.result.result === "draw" ? 0.5 : 0;
    const whiteNew = rated ? newRating(whiteRating, blackRating, whiteScore) : whiteRating;
    const blackNew = rated ? newRating(blackRating, whiteRating, 1 - whiteScore) : blackRating;

    const whitePhoto =
      this.players.white.photoURL ||
      (typeof whiteUser?.photoURL === "string" && whiteUser.photoURL.startsWith("https://")
        ? whiteUser.photoURL
        : undefined);
    const blackPhoto =
      this.players.black.photoURL ||
      (typeof blackUser?.photoURL === "string" && blackUser.photoURL.startsWith("https://")
        ? blackUser.photoURL
        : undefined);

    await saveGame({
      gameId: this.gameId,
      // The GSI is keyed on a single userId, so white owns the index entry and
      // black is found through the tournament pairing.
      userId: this.players.white.uid,
      opponentUserId: this.players.black.uid,
      white: {
        id: this.players.white.uid,
        name: this.players.white.username,
        ...(whitePhoto ? { photoURL: whitePhoto } : {}),
      },
      black: {
        id: this.players.black.uid,
        name: this.players.black.username,
        ...(blackPhoto ? { photoURL: blackPhoto } : {}),
      },
      moves: this.chess.history({ verbose: true }).map((m) => ({
        san: m.san,
        from: m.from,
        to: m.to,
      })),
      fen: this.chess.fen(),
      pgn: this.chess.pgn(),
      status: "finished",
      result: this.result,
      rated,
      timeControl: this.timeControl,
      category,
      tournamentId: this.pairing.tournamentId,
      round: this.pairing.round,
      ...(this.pairing.teamFriendly
        ? {
            kind: "team_friendly",
            teamId: this.pairing.teamId,
            playRequestId: this.pairing.playRequestId,
          }
        : {}),
      createdAt: new Date().toISOString(),
      whiteRating,
      blackRating,
      whiteNewRating: whiteNew,
      blackNewRating: blackNew,
    });

    await Promise.all([
      ...(rated
        ? [
            setUserRating(this.players.white.uid, category, whiteNew),
            setUserRating(this.players.black.uid, category, blackNew),
          ]
        : []),
      ...(this.pairing.teamFriendly
        ? []
        : [setPairingResult(pairingIdOf(this.pairing), this.result.result)]),
    ]);

    if (rated) {
      this.broadcast("game:rated", {
        white: { before: whiteRating, after: whiteNew },
        black: { before: blackRating, after: blackNew },
      });
    }
  }

  dispose() {
    this.stopTimer();
    if (this.botTimer) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }
  }
}
