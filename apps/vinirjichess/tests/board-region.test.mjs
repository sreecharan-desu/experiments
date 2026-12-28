import test from "node:test";
import assert from "node:assert/strict";
import { inBoardRegion, pickDefenderUci, uciInBoardRegion } from "../src/lib/boardRegion.ts";

test("inBoardRegion respects teaching board size", () => {
  assert.equal(inBoardRegion("a1", 4), true);
  assert.equal(inBoardRegion("d4", 4), true);
  assert.equal(inBoardRegion("e4", 4), false);
  assert.equal(inBoardRegion("a5", 4), false);
  assert.equal(inBoardRegion("f6", 6), true);
  assert.equal(inBoardRegion("h8", 6), false);
});

test("uciInBoardRegion checks from and to", () => {
  assert.equal(uciInBoardRegion("b1a1", 4), true);
  assert.equal(uciInBoardRegion("h8g8", 4), false);
});

test("pickDefenderUci stays on small board", () => {
  const fen = "8/8/8/8/kQ6/8/K7/8 b - - 0 1";
  for (let i = 0; i < 20; i += 1) {
    const uci = pickDefenderUci(fen, 4);
    assert.ok(uci);
    assert.equal(uciInBoardRegion(uci, 4), true);
  }
});
