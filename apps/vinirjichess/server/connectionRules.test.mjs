import test from "node:test";
import assert from "node:assert/strict";
import {
  autoClaimTimeoutMs,
  disconnectTimeoutMs,
  noShowTimeoutMs,
  pairingAbandonMs,
  speedOf,
  timeForFirstMoveMs,
} from "./connectionRules.mjs";

test("speed buckets match Lichess estimates of a 40-move game", () => {
  assert.equal(speedOf({ initial: 20_000, increment: 0 }), "ultraBullet");
  assert.equal(speedOf({ initial: 60_000, increment: 0 }), "bullet");
  assert.equal(speedOf({ initial: 180_000, increment: 0 }), "blitz");
  assert.equal(speedOf({ initial: 600_000, increment: 0 }), "rapid");
  assert.equal(speedOf({ initial: 1_800_000, increment: 0 }), "classical");
});

test("tournament first-move windows follow lila Game.timeForFirstMove", () => {
  assert.equal(timeForFirstMoveMs({ initial: 60_000, increment: 0 }), 16_000);
  assert.equal(timeForFirstMoveMs({ initial: 180_000, increment: 0 }), 21_000);
  assert.equal(timeForFirstMoveMs({ initial: 600_000, increment: 0 }), 25_000);
  assert.equal(timeForFirstMoveMs({ initial: 1_800_000, increment: 0 }), 30_000);
});

test("disconnect grace scales with speed like RoundSocket.povDisconnectTimeout", () => {
  assert.equal(disconnectTimeoutMs({ initial: 60_000, increment: 0 }), 30_000);
  assert.equal(disconnectTimeoutMs({ initial: 180_000, increment: 0 }), 60_000);
  assert.equal(disconnectTimeoutMs({ initial: 600_000, increment: 0 }), 120_000);
  assert.equal(disconnectTimeoutMs({ initial: 1_800_000, increment: 0 }), 300_000);
});

test("no-show and auto-claim are multiples of the Lichess bases", () => {
  const blitz = { initial: 180_000, increment: 0 };
  assert.equal(noShowTimeoutMs(blitz), 42_000);
  assert.equal(autoClaimTimeoutMs(blitz), 120_000);
  assert.equal(pairingAbandonMs(blitz), 84_000);
});
