import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canReviewMateNext,
  canReviewMatePrev,
  clampMateIndex,
  fenAtMatePly,
  furthestMateIndex,
  mateJumpToIndex,
  normalizeMateProgress,
} from "../src/lib/mates/trainerProgress.ts";

test("clampMateIndex keeps cursor inside the path", () => {
  assert.equal(clampMateIndex(-1, 10), 0);
  assert.equal(clampMateIndex(5, 10), 5);
  assert.equal(clampMateIndex(12, 10), 10);
});

test("review navigation can walk the whole set", () => {
  assert.equal(canReviewMatePrev(0), false);
  assert.equal(canReviewMatePrev(2), true);
  assert.equal(canReviewMateNext(18, 5, 20), true);
  assert.equal(canReviewMateNext(19, 5, 20), false);
});

test("mateJumpToIndex maps a 1-based number onto the set", () => {
  assert.equal(mateJumpToIndex("245", 456), 244);
  assert.equal(mateJumpToIndex(1, 456), 0);
  assert.equal(mateJumpToIndex(999, 456), 455);
  assert.equal(mateJumpToIndex("nope", 456), null);
  assert.equal(mateJumpToIndex(3, 0), null);
});

test("normalizeMateProgress keeps the high-water mark", () => {
  const next = normalizeMateProgress({ learnIndex: 12, mixIndex: 4, learnPly: 1, mixPly: 0, stormBest: 2 });
  assert.equal(next.learnFurthest, 12);
  assert.equal(next.mixFurthest, 4);
});

test("fenAtMatePly restores a partial mate-in-two line", () => {
  const puzzle = {
    id: "m2",
    fen: "6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1",
    solution: ["g2g4", "g7g5", "h2h4"],
  };
  const start = fenAtMatePly(puzzle, 0);
  const afterReply = fenAtMatePly(puzzle, 2);
  assert.notEqual(start.fen, afterReply.fen);
  assert.equal(afterReply.ply, 2);
  assert.ok(afterReply.lastMove);
});

test("furthestMateIndex reads learn vs mix progress", () => {
  assert.equal(
    furthestMateIndex({ learnIndex: 4, mixIndex: 9, learnPly: 0, mixPly: 0, stormBest: 0 }, "learn"),
    4,
  );
  assert.equal(
    furthestMateIndex({ learnIndex: 4, mixIndex: 9, learnPly: 0, mixPly: 0, stormBest: 0 }, "mix"),
    9,
  );
});
