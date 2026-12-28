import test from "node:test";
import assert from "node:assert/strict";

import { countdownParts, formatCountdownCompact, isPastStart } from "../src/lib/countdown.ts";

const MS = {
  second: 1_000,
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
};

test("splits a long wait into days hours minutes seconds", () => {
  const parts = countdownParts(1 * MS.day + 22 * MS.hour + 59 * MS.minute + 37 * MS.second);
  assert.deepEqual(parts, { days: 1, hours: 22, minutes: 59, seconds: 37 });
});

test("does not collapse a day-plus wait into a raw minute count", () => {
  const ms = 23 * MS.hour + 0 * MS.minute + 5 * MS.second;
  const compact = formatCountdownCompact(ms);
  assert.equal(compact.includes(":"), false);
  assert.equal(compact, "23h 0m 5s");
});

test("keeps seconds visible for a short next-round pause", () => {
  assert.equal(formatCountdownCompact(12_400), "0m 13s");
  assert.deepEqual(countdownParts(0), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test("rejects a start that is already in the past", () => {
  const now = Date.parse("2026-08-18T12:03:00+05:30");
  assert.equal(isPastStart("2026-08-18T10:00:00+05:30", now), true);
  assert.equal(isPastStart("2026-08-18T13:00:00+05:30", now), false);
});
