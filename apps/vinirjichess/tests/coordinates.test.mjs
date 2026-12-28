import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyCoordInput,
  elapsedBarPercent,
  formatCoordClock,
  isSquareName,
  nextSquare,
  orientationFromChoice,
  COORD_DURATION_MS,
} from "../src/lib/coordinates.ts";

function seq(values) {
  let i = 0;
  return () => {
    const value = values[Math.min(i, values.length - 1)];
    i += 1;
    return value;
  };
}

test("isSquareName accepts only algebraic squares", () => {
  assert.equal(isSquareName("d8"), true);
  assert.equal(isSquareName("a1"), true);
  assert.equal(isSquareName("h8"), true);
  assert.equal(isSquareName("i4"), false);
  assert.equal(isSquareName("a9"), false);
  assert.equal(isSquareName("d"), false);
});

test("nextSquare never repeats the previous square", () => {
  for (let i = 0; i < 80; i += 1) {
    const next = nextSquare("d4");
    assert.notEqual(next, "d4");
    assert.equal(isSquareName(next), true);
  }
});

test("nextSquare can keep the file when only the rank is forced to change", () => {
  // 0.9 keeps all files; 0.25 picks file c; 0.0 picks the first remaining rank.
  const square = nextSquare("c3", seq([0.9, 0.25, 0.0]));
  assert.equal(square[0], "c");
  assert.notEqual(square[1], "3");
});

test("nextSquare can keep the rank when only the file is forced to change", () => {
  const square = nextSquare("c3", seq([0.1, 0.0, 0.25]));
  assert.notEqual(square[0], "c");
  assert.equal(square[1], "3");
});

test("applyCoordInput walks file then rank like Lichess", () => {
  assert.deepEqual(applyCoordInput("D", "d8"), { kind: "keep", value: "d" });
  assert.deepEqual(applyCoordInput("d8", "d8"), { kind: "correct" });
  assert.deepEqual(applyCoordInput("d4", "d8"), { kind: "wrong" });
  assert.deepEqual(applyCoordInput("ab", "d8"), { kind: "keep", value: "b" });
  assert.deepEqual(applyCoordInput("9", "d8"), { kind: "keep", value: "" });
});

test("orientationFromChoice maps white, black, and a coin flip", () => {
  assert.equal(orientationFromChoice("white"), "white");
  assert.equal(orientationFromChoice("black"), "black");
  assert.equal(orientationFromChoice("random", () => 0.1), "white");
  assert.equal(orientationFromChoice("random", () => 0.9), "black");
});

test("clock and progress bar fill as time runs down", () => {
  assert.equal(formatCoordClock(30_000), "0:30");
  assert.equal(formatCoordClock(5_400), "0:06");
  assert.equal(formatCoordClock(0), "0:00");
  assert.equal(elapsedBarPercent(COORD_DURATION_MS), 0);
  assert.equal(elapsedBarPercent(0), 100);
  assert.equal(elapsedBarPercent(15_000), 50);
});
