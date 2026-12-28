import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import {
  filterPuzzlesBySideToMove,
  isTimedPuzzleStorm,
  sideToMoveFromFen,
} from "../src/lib/puzzles/playable.ts";

function alreadyGivingCheck(chess) {
  const opponent = chess.turn() === "w" ? "b" : "w";
  const king = chess
    .board()
    .flat()
    .find((cell) => cell && cell.type === "k" && cell.color === opponent);
  if (!king) return true;
  return chess.isAttacked(king.square, chess.turn());
}

function puzzlePositionIsOver(chess) {
  if (chess.isCheckmate() || chess.isStalemate()) return true;
  return alreadyGivingCheck(chess);
}

test("queen next to the king on the solver's turn is already over", () => {
  // The old abc-0010 / rank-flipped rush position: Black to play while
  // already checking the White king. chess.js still lists legal moves.
  const broken = new Chess("8/8/8/8/8/5k2/7q/7K b - - 0 1");
  assert.equal(broken.turn(), "b");
  assert.equal(broken.isCheckmate(), false);
  assert.equal(alreadyGivingCheck(broken), true);
  assert.equal(puzzlePositionIsOver(broken), true);
  assert.ok(broken.moves().includes("Qxh1") || broken.moves().includes("Qg2#"));
});

test("the same mate-in-1 is playable once the queen is not already checking", () => {
  const ready = new Chess("8/8/8/8/8/5k2/1q6/7K b - - 0 1");
  assert.equal(alreadyGivingCheck(ready), false);
  assert.equal(puzzlePositionIsOver(ready), false);
  const move = ready.move({ from: "b2", to: "g2" });
  assert.equal(move.san, "Qg2#");
  assert.equal(ready.isCheckmate(), true);
  assert.equal(puzzlePositionIsOver(ready), true);
});

test("a normal check for the side to move is not treated as already over", () => {
  const check = new Chess("4k3/8/8/8/8/8/8/4RK2 b - - 0 1");
  assert.equal(check.inCheck(), true);
  assert.equal(alreadyGivingCheck(check), false);
  assert.equal(puzzlePositionIsOver(check), false);
});

test("storm runs can filter puzzles to one side to move", () => {
  const puzzles = [
    { fen: "8/8/8/8/8/8/4K3/4k3 w - - 0 1" },
    { fen: "8/8/8/8/8/8/4k3/4K3 b - - 0 1" },
    { fen: "8/8/8/8/8/8/4K3/5k2 w - - 0 1" },
  ];
  assert.equal(sideToMoveFromFen(puzzles[0].fen), "w");
  assert.deepEqual(
    filterPuzzlesBySideToMove(puzzles, "w").map((p) => p.fen),
    [puzzles[0].fen, puzzles[2].fen],
  );
});

test("puzzle storm and jet auto-advance modes exclude rush", () => {
  assert.equal(isTimedPuzzleStorm("storm"), true);
  assert.equal(isTimedPuzzleStorm("jet"), true);
  assert.equal(isTimedPuzzleStorm("rush"), false);
});
