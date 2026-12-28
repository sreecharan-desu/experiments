import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { pickBotMove, skillFromRating } from "./botPlayer.mjs";

test("always returns a legal move from the start position", () => {
  const chess = new Chess();
  const move = pickBotMove(chess, 0.7);
  assert.ok(move);
  assert.doesNotThrow(() => chess.move(move));
});

test("maps academy ratings into a 0.2–0.95 skill band", () => {
  assert.ok(skillFromRating(100) >= 0.2);
  assert.ok(skillFromRating(400) < skillFromRating(1200));
  assert.ok(skillFromRating(1200) <= 0.95);
  assert.ok(skillFromRating(400) > skillFromRating(100));
});
