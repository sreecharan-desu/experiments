import test from "node:test";
import assert from "node:assert/strict";

import { feedbackResolvedPush, gameOverPush } from "../src/lib/pushCopy.ts";

test("white win by resignation is a loss for black", () => {
  assert.deepEqual(gameOverPush("white", "resignation", "white"), {
    title: "You won",
    body: "Your opponent resigned.",
  });
  assert.deepEqual(gameOverPush("white", "resignation", "black"), {
    title: "You lost",
    body: "You resigned.",
  });
});

test("disconnect awards the player who stayed", () => {
  assert.equal(gameOverPush("black", "disconnect", "black").title, "You won");
  assert.equal(gameOverPush("black", "disconnect", "white").body, "You left, and the game was awarded.");
});

test("draws use one banner for both seats", () => {
  const copy = gameOverPush("draw", "agreement", "white");
  assert.equal(copy.title, "Game drawn");
  assert.equal(copy.body, "Draw by agreement.");
  assert.deepEqual(copy, gameOverPush("draw", "agreement", "black"));
});

test("feedbackResolvedPush generates respectful bug notification copy", () => {
  const copy = feedbackResolvedPush("bug", "Piece drag freezes on Safari mobile");
  assert.equal(copy.title, "Bug resolved");
  assert.equal(
    copy.body,
    'The issue you reported has been resolved: "Piece drag freezes on Safari mobile". Thank you for helping improve vinirjichess!',
  );
});

test("feedbackResolvedPush generates feedback copy and truncates long snippets", () => {
  const longNote =
    "Please add sound effects for check and checkmate when playing in live Swiss tournaments with large clocks";
  const copy = feedbackResolvedPush("feedback", longNote);
  assert.equal(copy.title, "Feedback addressed");
  assert.ok(copy.body.includes("…"));
  assert.ok(copy.body.startsWith('Your feedback has been addressed: "'));
});
