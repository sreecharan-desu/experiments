import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import {
  MATE_CHECKMATES,
  MATE_EASY,
  MATE_LEARN,
  MATE_MIX,
  MATE_POLGAR,
  MATE_TOUGH,
  MATE_STORM_DURATION_MS,
  formatMateClock,
  learnMatePuzzles,
  mixMatePuzzles,
  puzzlesForMode,
  shuffleMatePuzzles,
  tryMateMove,
} from "../src/lib/mates/mateInOne.ts";

test("learn order is easy, then the mixed book set, then tough, then checkmates", () => {
  const easy = ["e1", "e2", "e3"];
  const polgar = ["p1", "p2"];
  const tough = ["t1"];
  const checkmates = ["c1"];
  assert.deepEqual(learnMatePuzzles(easy, polgar, tough, checkmates), [
    "e1",
    "e2",
    "e3",
    "p1",
    "p2",
    "t1",
    "c1",
  ]);
});

test("mix order interleaves easy, the book mix, tough, then checkmates", () => {
  const easy = Array.from({ length: 25 }, (_, i) => `e${i + 1}`);
  const polgar = Array.from({ length: 105 }, (_, i) => `p${i + 1}`);
  const tough = ["t1", "t2", "t3"];
  const checkmates = ["c1", "c2"];
  const mix = mixMatePuzzles(easy, polgar, tough, checkmates);
  assert.deepEqual(mix.slice(0, 20), easy.slice(0, 20));
  assert.deepEqual(mix.slice(20, 120), polgar.slice(0, 100));
  assert.deepEqual(mix.slice(120, 125), easy.slice(20));
  assert.deepEqual(mix.slice(125, 130), polgar.slice(100));
  assert.deepEqual(mix.slice(130, 133), tough);
  assert.deepEqual(mix.slice(-2), checkmates);
  assert.equal(mix.length, 25 + 105 + 3 + 2);
});

test("bundled mix follows the same slices on the real sets", () => {
  assert.equal(MATE_EASY.length, 120);
  assert.equal(MATE_POLGAR.length, 306);
  assert.equal(MATE_TOUGH.length, 30);
  assert.equal(MATE_CHECKMATES.length, 185);
  assert.equal(MATE_LEARN.length, 641);
  assert.equal(MATE_MIX.length, 641);
  assert.equal(MATE_MIX[0].id, "easy-1");
  assert.equal(MATE_MIX[19].id, "easy-20");
  assert.equal(MATE_MIX[20].id, "polgar-1");
  assert.equal(MATE_MIX[119].id, "polgar-100");
  assert.equal(MATE_MIX[120].id, "easy-21");
  assert.equal(MATE_MIX[219].id, "easy-120");
  assert.equal(MATE_MIX[220].id, "polgar-101");
  assert.equal(MATE_MIX[425].id, "polgar-306");
  assert.equal(MATE_MIX[426].id, "tough-1");
  assert.equal(MATE_MIX[455].id, "tough-30");
  assert.equal(MATE_MIX[456].id, "checkmates-1");
  assert.equal(MATE_MIX[640].id, "checkmates-185");
  assert.deepEqual(
    MATE_LEARN.map((p) => p.id),
    [...MATE_EASY, ...MATE_POLGAR, ...MATE_TOUGH, ...MATE_CHECKMATES].map((p) => p.id),
  );
  assert.equal(puzzlesForMode("storm").length, MATE_MIX.length);
});

test("every bundled mate is a legal mate in one", () => {
  for (const puzzle of MATE_LEARN) {
    assert.equal(puzzle.solution.length, 1, puzzle.id);
    const chess = new Chess(puzzle.fen);
    const uci = puzzle.solution[0];
    const move = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4] || "q",
    });
    assert.ok(move, puzzle.id);
    assert.equal(chess.isCheckmate(), true, puzzle.id);
  }
});

test("tryMateMove plays the chosen promotion piece, never a default queen", () => {
  const fen = "N1n5/1kPP4/8/8/4K3/8/Q7/8 w - - 0 1";
  assert.equal(tryMateMove(fen, "d7", "d8").legal, false);

  const asQueen = tryMateMove(fen, "d7", "d8", "q");
  assert.equal(asQueen.legal, true);
  if (!asQueen.legal) return;
  assert.equal(asQueen.uci, "d7d8q");

  const asKnight = tryMateMove(fen, "d7", "d8", "n");
  assert.equal(asKnight.legal, true);
  if (!asKnight.legal) return;
  assert.equal(asKnight.mate, true);
  assert.equal(asKnight.uci, "d7d8n");
});

test("tryMateMove rejects a non-mating legal move", () => {
  const fen = "4k3/8/4K3/8/8/8/R7/8 w - - 0 1";
  const result = tryMateMove(fen, "a2", "a3");
  assert.equal(result.legal, true);
  if (!result.legal) return;
  assert.equal(result.mate, false);
});

test("storm shuffle keeps every mix puzzle once", () => {
  const seq = [0.9, 0.1, 0.4, 0.8, 0.2, 0.6, 0.3, 0.7];
  let i = 0;
  const rng = () => {
    const value = seq[i % seq.length];
    i += 1;
    return value;
  };
  const shuffled = shuffleMatePuzzles(MATE_MIX.slice(0, 8), rng);
  assert.equal(shuffled.length, 8);
  assert.deepEqual(
    [...shuffled.map((p) => p.id)].sort(),
    MATE_MIX.slice(0, 8)
      .map((p) => p.id)
      .sort(),
  );
});

test("storm clock formats minutes and seconds", () => {
  assert.equal(formatMateClock(MATE_STORM_DURATION_MS), "3:00");
  assert.equal(formatMateClock(65_400), "1:06");
  assert.equal(formatMateClock(0), "0:00");
});
