import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import { MATE_MIX } from "../src/lib/mates/mateInOne.ts";
import { MATE_TWO } from "../src/lib/mates/mateInTwo.ts";
import { VINIRJI_STORM } from "../src/lib/mates/vinirjiStorm.ts";
import { applyPlayerMatePly, lineIsLegalMate } from "../src/lib/mates/playLine.ts";
import { shuffleMatePuzzles } from "../src/lib/mates/mateInOne.ts";

const FIRST = MATE_TWO[0];
const RH2_MATE = MATE_TWO.find(
  (puzzle) => puzzle.fen === "8/5pkp/p3p1p1/5n2/3P4/P2R1NP1/3RQPK1/1rq4r b - - 0 1",
);

test("bundled mate in two set is legal three-ply mates", () => {
  assert.equal(MATE_TWO.length, 617);
  assert.equal(MATE_TWO[0].id, "m2-1");
  assert.equal(MATE_TWO[616].id, "m2-617");
  const ids = new Set(MATE_TWO.map((p) => p.id));
  assert.equal(ids.size, 617);
  for (const puzzle of MATE_TWO) {
    assert.equal(puzzle.solution.length, 3, puzzle.id);
    assert.equal(lineIsLegalMate(puzzle.fen, puzzle.solution), true, puzzle.id);
  }
});

test("Event 389 uses the mating Rh2+ Kxh2 Qh1# line", () => {
  assert.ok(RH2_MATE);
  assert.deepEqual(RH2_MATE?.solution, ["h1h2", "g2h2", "c1h1"]);
});

test("Vinirji storm mixes every mate in one and mate in two", () => {
  assert.equal(VINIRJI_STORM.length, MATE_MIX.length + MATE_TWO.length);
  assert.equal(VINIRJI_STORM.length, 1258);
  assert.equal(VINIRJI_STORM[0].id, MATE_MIX[0].id);
  assert.equal(VINIRJI_STORM[MATE_MIX.length].id, MATE_TWO[0].id);
});

test("storm shuffle keeps every Vinirji puzzle once", () => {
  const seq = [0.9, 0.1, 0.4, 0.8, 0.2, 0.6, 0.3, 0.7];
  let i = 0;
  const rng = () => {
    const value = seq[i % seq.length];
    i += 1;
    return value;
  };
  const sample = VINIRJI_STORM.slice(0, 8);
  const shuffled = shuffleMatePuzzles(sample, rng);
  assert.deepEqual(
    [...shuffled.map((p) => p.id)].sort(),
    sample.map((p) => p.id).sort(),
  );
});

test("first mate in two: first move, opponent reply, then mate", () => {
  const first = applyPlayerMatePly({
    fen: FIRST.fen,
    solution: FIRST.solution,
    ply: 0,
    from: "d2",
    to: "g5",
  });
  assert.equal(first.kind, "partial");
  if (first.kind !== "partial") return;
  assert.equal(first.nextPly, 2);

  const chess = new Chess(FIRST.fen);
  chess.move({ from: "d2", to: "g5" });
  chess.move({ from: "d8", to: "e8" });
  assert.equal(first.replyFen, chess.fen());

  const mate = applyPlayerMatePly({
    fen: first.replyFen,
    solution: FIRST.solution,
    ply: 2,
    from: "d1",
    to: "d8",
  });
  assert.equal(mate.kind, "solved");
});

test("a mate in one on a mate-in-two board still counts", () => {
  const fen = "4k3/8/4K3/8/8/8/R7/8 w - - 0 1";
  const result = applyPlayerMatePly({
    fen,
    solution: ["a2a4", "e8d8", "a4a8"],
    ply: 0,
    from: "a2",
    to: "a8",
  });
  assert.equal(result.kind, "solved");
});

test("a wrong first move on mate in two is a line miss", () => {
  const result = applyPlayerMatePly({
    fen: FIRST.fen,
    solution: FIRST.solution,
    ply: 0,
    from: "d2",
    to: "e3",
  });
  assert.equal(result.kind, "wrong");
  if (result.kind !== "wrong") return;
  assert.equal(result.missKind, "line");
  assert.equal(result.expectedUci, "d2g5");
});
