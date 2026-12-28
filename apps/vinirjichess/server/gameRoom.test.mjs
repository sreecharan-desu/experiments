/**
 * Smoke tests for the authoritative game room.
 * Run: node --test server/gameRoom.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { GameRoom } from "./gameRoom.mjs";

const WHITE = "uid-white";
const BLACK = "uid-black";

function makeRoom(
  timeControl = { initial: 60_000, increment: 0 },
  { seat = true, timeouts } = {},
) {
  const events = [];
  const io = {
    to: () => ({ emit: (event, payload) => events.push({ event, payload }) }),
  };

  const room = new GameRoom({
    io,
    gameId: "test-game",
    pairing: {
      tournamentId: "t1",
      round: 1,
      boardNumber: 1,
      whiteUserId: WHITE,
      whiteUsername: "white",
      blackUserId: BLACK,
      blackUsername: "black",
    },
    timeControl,
    timeouts,
  });

  // Persisting needs DynamoDB; these tests cover the rules and clock only.
  room.persist = async () => {};
  room.markStarted = async () => {};

  if (seat) {
    room.players.white.connected = true;
    room.players.black.connected = true;
    room.maybeStart();
  }

  return { room, events };
}

test("clock only starts once both players are present", () => {
  const { room } = makeRoom();
  assert.equal(room.status, "active");
  assert.notEqual(room.turnStartedAt, null);
  room.dispose();
});

test("rejects a move from the player who is not on turn", () => {
  const { room } = makeRoom();
  const error = room.applyMove(BLACK, { from: "e7", to: "e5" });
  assert.equal(error, "It is not your turn.");
  room.dispose();
});

test("rejects an illegal move and leaves the position untouched", () => {
  const { room } = makeRoom();
  const before = room.chess.fen();
  const error = room.applyMove(WHITE, { from: "e2", to: "e5" });
  assert.equal(error, "Illegal move.");
  assert.equal(room.chess.fen(), before);
  room.dispose();
});

test("rejects a move from someone who is not in the game", () => {
  const { room } = makeRoom();
  const error = room.applyMove("stranger", { from: "e2", to: "e4" });
  assert.equal(error, "You are not a player in this game.");
  room.dispose();
});

test("accepts a legal move and hands the turn over", () => {
  const { room, events } = makeRoom();
  assert.equal(room.applyMove(WHITE, { from: "e2", to: "e4" }), null);
  assert.equal(room.turnColor(), "black");
  assert.ok(events.some((e) => e.event === "game:move"));
  room.dispose();
});

test("increment is added to the mover's clock", () => {
  const { room } = makeRoom({ initial: 60_000, increment: 5_000 });
  room.applyMove(WHITE, { from: "e2", to: "e4" });
  // The move is instant in a test, so white should be near 60s + 5s.
  assert.ok(room.clocks.white > 64_000, `expected >64s, got ${room.clocks.white}`);
  room.dispose();
});

test("only the side to move loses time", async () => {
  const { room } = makeRoom();
  await new Promise((r) => setTimeout(r, 250));
  const clocks = room.liveClocks();
  assert.ok(clocks.white < 60_000);
  assert.equal(clocks.black, 60_000);
  room.dispose();
});

test("flagging ends the game in the opponent's favour", async () => {
  const { room, events } = makeRoom({ initial: 150, increment: 0 });
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(room.status, "finished");
  assert.equal(room.result.result, "black");
  assert.equal(room.result.reason, "timeout");
  assert.ok(events.some((e) => e.event === "game:over"));
  room.dispose();
});

test("checkmate is detected and attributed to the mating side", () => {
  const { room } = makeRoom();
  room.applyMove(WHITE, { from: "f2", to: "f3" });
  room.applyMove(BLACK, { from: "e7", to: "e5" });
  room.applyMove(WHITE, { from: "g2", to: "g4" });
  room.applyMove(BLACK, { from: "d8", to: "h4" });
  assert.equal(room.status, "finished");
  assert.equal(room.result.result, "black");
  assert.equal(room.result.reason, "checkmate");
  room.dispose();
});

test("resigning awards the win to the opponent", () => {
  const { room } = makeRoom();
  room.resign(WHITE);
  assert.equal(room.result.result, "black");
  assert.equal(room.result.reason, "resignation");
  room.dispose();
});

test("a draw offer must be accepted by the other player", () => {
  const { room } = makeRoom();
  room.applyMove(WHITE, { from: "e2", to: "e4" });
  room.applyMove(BLACK, { from: "e7", to: "e5" });
  room.offerDraw(WHITE);
  // The offering side cannot accept their own offer.
  room.respondToDraw(WHITE, true);
  assert.equal(room.status, "active");

  room.respondToDraw(BLACK, true);
  assert.equal(room.result.result, "draw");
  assert.equal(room.result.reason, "agreement");
  room.dispose();
});

test("a draw cannot be offered before both sides have moved", () => {
  const { room } = makeRoom();
  room.offerDraw(WHITE);
  assert.equal(room.drawOfferFrom, null);
  room.dispose();
});

test("missing the first move awards a no-start win", async () => {
  const { room } = makeRoom({ initial: 60_000, increment: 0 }, { timeouts: { firstMoveMs: 80 } });
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(room.status, "finished");
  assert.equal(room.result.result, "black");
  assert.equal(room.result.reason, "no start");
  room.dispose();
});

test("the first-move window resets for black after white moves", async () => {
  const { room } = makeRoom({ initial: 60_000, increment: 0 }, { timeouts: { firstMoveMs: 200 } });
  assert.equal(room.applyMove(WHITE, { from: "e2", to: "e4" }), null);
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(room.status, "finished");
  assert.equal(room.result.result, "white");
  assert.equal(room.result.reason, "no start");
  room.dispose();
});

test("after two plies the first-move timer no longer applies", async () => {
  const { room } = makeRoom({ initial: 60_000, increment: 0 }, { timeouts: { firstMoveMs: 80 } });
  room.applyMove(WHITE, { from: "e2", to: "e4" });
  room.applyMove(BLACK, { from: "e7", to: "e5" });
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(room.status, "active");
  room.dispose();
});

test("disconnecting does not resign the game", () => {
  const { room } = makeRoom();
  room.players.white.connected = false;
  room.players.white.goneSince = Date.now();
  room.removeSocket("missing");
  assert.equal(room.status, "active");
  assert.equal(room.result, null);
  room.dispose();
});

test("the opponent can claim after the disconnect grace", async () => {
  const { room } = makeRoom(
    { initial: 60_000, increment: 0 },
    { timeouts: { disconnectMs: 50, autoClaimMs: 5_000 } },
  );
  room.players.black.connected = false;
  room.players.black.goneSince = Date.now() - 80;
  assert.equal(room.claim(WHITE), null);
  assert.equal(room.result.result, "white");
  assert.equal(room.result.reason, "disconnect");
  room.dispose();
});

test("a claim is refused while the opponent can still rejoin", () => {
  const { room } = makeRoom(
    { initial: 60_000, increment: 0 },
    { timeouts: { disconnectMs: 5_000 } },
  );
  room.players.black.connected = false;
  room.players.black.goneSince = Date.now();
  assert.match(room.claim(WHITE), /rejoin/i);
  assert.equal(room.status, "active");
  room.dispose();
});

test("rejoining clears the gone timer so a claim is no longer valid", () => {
  const { room } = makeRoom(
    { initial: 60_000, increment: 0 },
    { timeouts: { disconnectMs: 50 } },
  );
  room.players.black.connected = false;
  room.players.black.goneSince = Date.now() - 80;
  room.addPlayer("black", { id: "sock-b" });
  assert.match(room.claim(WHITE), /connected/i);
  assert.equal(room.status, "active");
  room.dispose();
});

test("a long disconnect auto-resigns so the round can continue", async () => {
  const { room } = makeRoom(
    { initial: 60_000, increment: 0 },
    { timeouts: { disconnectMs: 40, autoClaimMs: 80 } },
  );
  room.players.white.connected = false;
  room.players.white.goneSince = Date.now() - 20;
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(room.status, "finished");
  assert.equal(room.result.result, "black");
  assert.equal(room.result.reason, "disconnect");
  room.dispose();
});

test("a seated player wins if the opponent never sits", async () => {
  const { room } = makeRoom(
    { initial: 60_000, increment: 0 },
    { seat: false, timeouts: { noShowMs: 80 } },
  );
  room.addPlayer("white", { id: "sock-w" });
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(room.status, "finished");
  assert.equal(room.result.result, "white");
  assert.equal(room.result.reason, "no show");
  room.dispose();
});

test("clocks stay stopped until both players have sat", () => {
  const { room } = makeRoom({ initial: 60_000, increment: 0 }, { seat: false });
  room.addPlayer("white", { id: "sock-w" });
  assert.equal(room.status, "waiting");
  assert.equal(room.turnStartedAt, null);
  room.dispose();
});

test("no moves are accepted after the game ends", () => {
  const { room } = makeRoom();
  room.resign(BLACK);
  const error = room.applyMove(WHITE, { from: "e2", to: "e4" });
  assert.equal(error, "This game is not in progress.");
  room.dispose();
});

test("bot vs bot plays a stretch of legal moves", () => {
  const { room } = makeRoom({ initial: 600_000, increment: 0 }, { seat: false });
  room.players.white.isBot = true;
  room.players.white.connected = true;
  room.players.black.isBot = true;
  room.players.black.connected = true;
  room.maybeStart();
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  for (let i = 0; i < 80 && room.status === "active"; i += 1) {
    room.playBotTurn();
  }
  assert.ok(room.plyCount() >= 8, `only ${room.plyCount()} plies`);
  room.dispose();
});

test("ephemeral rooms skip dynamo persist", async () => {
  const { room } = makeRoom();
  room.ephemeral = true;
  let called = false;
  room.persist = async () => {
    called = true;
  };
  await room.finish("white", "resign");
  assert.equal(called, false);
  room.dispose();
});
