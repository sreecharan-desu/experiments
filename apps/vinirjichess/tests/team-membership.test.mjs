import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PENDING_MEMBER_MESSAGE,
  isApprovedMember,
  isPendingMember,
} from "../src/server/types/Team.ts";

const member = (status, role = "member") => ({
  teamId: "team_x",
  userId: "uid_x",
  username: "player",
  role,
  joinedAt: "2026-01-01T00:00:00.000Z",
  ...(status ? { status } : {}),
});

test("legacy members without status are approved", () => {
  assert.equal(isApprovedMember(member(undefined)), true);
  assert.equal(isPendingMember(member(undefined)), false);
});

test("pending members are not approved until the coach accepts", () => {
  assert.equal(isApprovedMember(member("pending")), false);
  assert.equal(isPendingMember(member("pending")), true);
  assert.equal(isApprovedMember(member("approved")), true);
  assert.equal(isPendingMember(member("approved")), false);
});

test("the leader is always approved even if status is missing or pending", () => {
  assert.equal(isApprovedMember(member(undefined, "leader")), true);
  assert.equal(isApprovedMember(member("pending", "leader")), true);
  assert.equal(isPendingMember(member("pending", "leader")), false);
});

test("null membership is neither pending nor approved", () => {
  assert.equal(isApprovedMember(null), false);
  assert.equal(isPendingMember(null), false);
});

test("pending gate copy is stable for the tournament waiting screen", () => {
  assert.match(PENDING_MEMBER_MESSAGE, /approve you/);
});
