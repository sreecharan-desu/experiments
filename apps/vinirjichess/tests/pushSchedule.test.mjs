import test from "node:test";
import assert from "node:assert/strict";

import {
  dispatchId,
  isGameWaitDue,
  isNextRoundSoonDue,
  isReengageDue,
  isStartDayReminderDue,
  isStartFiveReminderDue,
  isStartOneReminderDue,
  isStartSoonReminderDue,
  isoWeekKey,
  MS,
  notifyPrefsOf,
  PUSH_WINDOWS,
} from "../src/lib/pushSchedule.ts";

const now = Date.UTC(2026, 7, 18, 12, 0, 0);

test("24h reminder fires in the day-before window and not when the start is close", () => {
  const inWindow = new Date(now + 24 * MS.hour).toISOString();
  const tooSoon = new Date(now + 90 * MS.minute).toISOString();
  const tooFar = new Date(now + 3 * MS.day).toISOString();
  assert.equal(isStartDayReminderDue(inWindow, now), true);
  assert.equal(isStartDayReminderDue(tooSoon, now), false);
  assert.equal(isStartDayReminderDue(tooFar, now), false);
});

test("30-minute reminder is the 7–40 minute band, not the last minutes", () => {
  const soon = new Date(now + 25 * MS.minute).toISOString();
  const five = new Date(now + 5 * MS.minute).toISOString();
  const one = new Date(now + 50_000).toISOString();
  const justStarted = new Date(now - 1_000).toISOString();
  const later = new Date(now + 2 * MS.hour).toISOString();
  assert.equal(isStartSoonReminderDue(soon, now), true);
  assert.equal(isStartSoonReminderDue(five, now), false);
  assert.equal(isStartSoonReminderDue(one, now), false);
  assert.equal(isStartSoonReminderDue(justStarted, now), false);
  assert.equal(isStartSoonReminderDue(later, now), false);
});

test("5-minute and 1-minute start pings do not overlap", () => {
  const five = new Date(now + 5 * MS.minute).toISOString();
  const one = new Date(now + 55_000).toISOString();
  const eight = new Date(now + 8 * MS.minute).toISOString();
  assert.equal(isStartFiveReminderDue(five, now), true);
  assert.equal(isStartOneReminderDue(five, now), false);
  assert.equal(isStartFiveReminderDue(one, now), false);
  assert.equal(isStartOneReminderDue(one, now), true);
  assert.equal(isStartFiveReminderDue(eight, now), false);
  assert.equal(isStartOneReminderDue(new Date(now - 1_000).toISOString(), now), false);
});

test("next-round ping only runs when the interval itself is long enough", () => {
  const due = new Date(now + 4 * MS.minute).toISOString();
  assert.equal(isNextRoundSoonDue(due, 15_000, now), false);
  assert.equal(isNextRoundSoonDue(due, 10 * MS.minute, now), true);
  assert.equal(isNextRoundSoonDue(new Date(now + 20 * MS.minute).toISOString(), 10 * MS.minute, now), false);
});

test("game-wait nudge is a short window after pairing", () => {
  const pairedAt = new Date(now - 3 * MS.minute).toISOString();
  const tooFresh = new Date(now - 30_000).toISOString();
  const stale = new Date(now - 20 * MS.minute).toISOString();
  assert.equal(isGameWaitDue(pairedAt, now), true);
  assert.equal(isGameWaitDue(tooFresh, now), false);
  assert.equal(isGameWaitDue(stale, now), false);
  assert.ok(PUSH_WINDOWS.gameWaitMaxMs < 15 * MS.minute);
});

test("re-engage is due after a week of silence, using createdAt as fallback", () => {
  const quiet = new Date(now - 8 * MS.day).toISOString();
  const recent = new Date(now - 2 * MS.day).toISOString();
  assert.equal(isReengageDue(quiet, undefined, now), true);
  assert.equal(isReengageDue(undefined, quiet, now), true);
  assert.equal(isReengageDue(recent, quiet, now), false);
  assert.equal(isReengageDue(undefined, undefined, now), false);
});

test("dispatch ids are stable and re-engage is keyed by ISO week", () => {
  assert.equal(dispatchId.startSoon("t1"), "tourney:t1:start-30m");
  assert.equal(dispatchId.startFive("t1"), "tourney:t1:start-5m");
  assert.equal(dispatchId.startOne("t1"), "tourney:t1:start-1m");
  assert.equal(dispatchId.boardReady("game_1"), "game:game_1:ready");
  assert.equal(isoWeekKey(now), "2026-W34");
  assert.equal(dispatchId.reengage("u1", now), "reengage:u1:2026-W34");
  assert.equal(dispatchId.reengage("u1", now + 2 * MS.day), "reengage:u1:2026-W34");
});

test("notify prefs default to on when the profile has never stored them", () => {
  assert.deepEqual(notifyPrefsOf(undefined), {
    tournaments: true,
    games: true,
    reengage: true,
  });
  assert.equal(notifyPrefsOf({ tournaments: false }).tournaments, false);
  assert.equal(notifyPrefsOf({ tournaments: false }).games, true);
});
