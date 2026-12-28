import test from "node:test";
import assert from "node:assert/strict";

import {
  assignFriendlyColors,
  isPlayRequestExpired,
} from "../src/server/services/TeamPlayRequestService.ts";

test("assignFriendlyColors honors white preference", () => {
  const seats = assignFriendlyColors("white", "alice", "bob");
  assert.equal(seats.whiteUserId, "alice");
  assert.equal(seats.blackUserId, "bob");
});

test("assignFriendlyColors honors black preference", () => {
  const seats = assignFriendlyColors("black", "alice", "bob");
  assert.equal(seats.whiteUserId, "bob");
  assert.equal(seats.blackUserId, "alice");
});

test("assignFriendlyColors random picks one side for challenger", () => {
  const seats = assignFriendlyColors("random", "alice", "bob");
  const ids = new Set([seats.whiteUserId, seats.blackUserId]);
  assert.deepEqual([...ids].sort(), ["alice", "bob"]);
});

test("pending request expires after expiresAt", () => {
  const request = {
    status: "pending",
    expiresAt: new Date(Date.now() - 1_000).toISOString(),
  };
  assert.equal(isPlayRequestExpired(request), true);
});

test("accepted request is never expired", () => {
  const request = {
    status: "accepted",
    expiresAt: new Date(Date.now() - 1_000).toISOString(),
  };
  assert.equal(isPlayRequestExpired(request), false);
});
