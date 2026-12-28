import assert from "node:assert/strict";
import { test } from "node:test";
import { START_FEN } from "../src/lib/setupPosition.ts";
import {
  isPlayableFen,
  parsePlayableFen,
  placePiece,
} from "../src/lib/setupPosition.ts";

test("the starting position is legal to play", () => {
  assert.equal(isPlayableFen(START_FEN), true);
  assert.equal(parsePlayableFen(START_FEN), START_FEN);
});

test("a side already giving check is not legal to play", () => {
  const broken = "8/8/8/8/8/5k2/7q/7K b - - 0 1";
  assert.equal(isPlayableFen(broken), false);
  assert.equal(parsePlayableFen(broken), null);
});

test("a plus-encoded URL FEN still parses", () => {
  const raw = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR+b+KQkq+e3+0+1";
  const parsed = parsePlayableFen(raw);
  assert.ok(parsed);
  assert.match(parsed, /^rnbqkbnr\/pppppppp\/8\/8\/4P3\/8\/PPPP1PPP\/RNBQKBNR b /);
});

test("pawns cannot be placed on the first or eighth rank", () => {
  const withPawn = placePiece(START_FEN, "e8", { type: "p", color: "w" });
  assert.equal(withPawn, START_FEN);
});

test("missing a king is not legal to play", () => {
  assert.equal(isPlayableFen("8/8/8/8/8/8/8/4K3 w - - 0 1"), false);
});
