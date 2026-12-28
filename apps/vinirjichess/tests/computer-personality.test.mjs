import { Chess } from "chess.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { START_FEN } from "../src/lib/setupPosition.ts";
import {
  fullMoveFromFen,
  isCustomStartFen,
  pickBeginnerMove,
  pickQuietMove,
  planComputerMove,
} from "../src/lib/computerPersonality.ts";

test("the starting position is not a custom engine game", () => {
  assert.equal(isCustomStartFen(null), false);
  assert.equal(isCustomStartFen(START_FEN), false);
  assert.equal(isCustomStartFen("4k3/8/8/8/8/8/8/4K3 w - - 0 1"), true);
});

test("level 1 always gifts pieces like a beginner", () => {
  const plan = planComputerMove({ level: 1, fullMove: 40, blundersUsed: 0 });
  assert.equal(plan.intent, "beginner");
  assert.equal(plan.movetimeMs, 0);
});

test("level 2 mostly skips the engine in the middlegame", () => {
  const quiet = planComputerMove({ level: 2, fullMove: 20, blundersUsed: 99, rng: () => 0 });
  assert.equal(quiet.intent, "quiet");
  const engine = planComputerMove({ level: 2, fullMove: 20, blundersUsed: 99, rng: () => 0.99 });
  assert.ok(engine.intent === "medium" || engine.intent === "blunder");
});

test("level 4 uses a short opening phase then mixed play", () => {
  const opening = planComputerMove({ level: 4, fullMove: 4, blundersUsed: 0, rng: () => 1 });
  assert.equal(opening.intent, "best");
  assert.equal(opening.depth, 3);
  const rest = planComputerMove({ level: 4, fullMove: 20, blundersUsed: 99, rng: () => 1 });
  assert.ok(rest.intent === "medium" || rest.intent === "blunder");
});

test("level 6 searches at full student depth when it uses the engine", () => {
  const opening = planComputerMove({ level: 6, fullMove: 10, blundersUsed: 0, rng: () => 1 });
  assert.equal(opening.intent, "best");
  assert.equal(opening.depth, 10);
  const rest = planComputerMove({ level: 6, fullMove: 40, blundersUsed: 99, rng: () => 1 });
  assert.equal(rest.intent, "medium");
  assert.equal(rest.depth, 12);
});

test("engine searches stay within a depth the browser WASM can finish", () => {
  for (const level of [2, 3, 4, 5, 6]) {
    const opening = planComputerMove({ level, fullMove: 1, blundersUsed: 99, rng: () => 1 });
    const rest = planComputerMove({ level, fullMove: 40, blundersUsed: 99, rng: () => 1 });
    assert.ok(opening.depth <= 12, `level ${level} opening`);
    assert.ok(rest.depth <= 12, `level ${level} rest`);
    if (opening.movetimeMs > 0) assert.ok(opening.movetimeMs <= 2200);
    if (rest.movetimeMs > 0) assert.ok(rest.movetimeMs <= 2200);
  }
  assert.equal(planComputerMove({ level: 1, fullMove: 1, blundersUsed: 0, strong: true }).depth, 12);
});

test("a custom position always uses the high engine", () => {
  const plan = planComputerMove({
    level: 1,
    fullMove: 1,
    blundersUsed: 0,
    strong: true,
  });
  assert.equal(plan.intent, "best");
  assert.equal(plan.depth, 12);
});

test("pickQuietMove returns a legal move", () => {
  const fen = START_FEN;
  const move = pickQuietMove(fen, () => 0);
  assert.ok(move);
  const board = new Chess(fen);
  const played = board.move({
    from: move.slice(0, 2),
    to: move.slice(2, 4),
    promotion: move[4],
  });
  assert.ok(played);
});

test("a beginner hangs the queen instead of capturing", () => {
  const fen = "4k3/8/8/8/8/8/4K3/Q6r w - - 0 1";
  const move = pickBeginnerMove(fen, () => 0);
  assert.ok(move);
  const board = new Chess(fen);
  const played = board.move({
    from: move.slice(0, 2),
    to: move.slice(2, 4),
    promotion: move[4],
  });
  assert.ok(played);
  const takesQueen = board.moves({ verbose: true }).some((m) => m.captured === "q");
  assert.equal(takesQueen, true);
  assert.equal(fullMoveFromFen(fen), 1);
});
