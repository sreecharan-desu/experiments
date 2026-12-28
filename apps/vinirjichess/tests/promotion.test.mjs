import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import {
  playUserMove,
  promotionColor,
} from "../src/lib/promotion.ts";

const PROMO_FEN = "8/4P3/8/8/8/8/8/4K2k w - - 0 1";

test("promotionColor is set only for a legal pawn promotion", () => {
  const game = new Chess(PROMO_FEN);
  assert.equal(promotionColor(game, "e7", "e8"), "w");
  assert.equal(promotionColor(game, "e1", "e2"), null);
  assert.equal(promotionColor(game, "e7", "e6"), null);
});

test("playUserMove refuses a promotion until a piece is chosen", () => {
  const game = new Chess(PROMO_FEN);
  assert.equal(playUserMove(game, { from: "e7", to: "e8" }), null);
  assert.equal(game.get("e8"), undefined);
  assert.equal(game.get("e7")?.type, "p");

  const rook = playUserMove(game, { from: "e7", to: "e8", promotion: "r" });
  assert.ok(rook);
  assert.equal(rook.promotion, "r");
  assert.equal(game.get("e8")?.type, "r");
});

test("playUserMove never substitutes queen for a missing promotion", () => {
  const game = new Chess(PROMO_FEN);
  playUserMove(game, { from: "e7", to: "e8" });
  assert.notEqual(game.get("e8")?.type, "q");
});
