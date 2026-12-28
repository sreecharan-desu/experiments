import test from "node:test";
import assert from "node:assert/strict";
import {
  LOAD_PREFIX,
  isLoadTestUid,
  isLoadTestGameId,
  loadTestPairing,
} from "./loadTest.mjs";

test("load-test pairing is ephemeral and numbered", () => {
  const pairing = loadTestPairing(7);
  assert.equal(pairing.ephemeral, true);
  assert.equal(pairing.gameId, `${LOAD_PREFIX}7`);
  assert.equal(pairing.whiteUserId, "loadtest_w_7");
  assert.equal(pairing.blackUserId, "loadtest_b_7");
  assert.equal(isLoadTestGameId(pairing.gameId), true);
  assert.equal(isLoadTestUid(pairing.whiteUserId), true);
  assert.equal(isLoadTestUid("user_abc"), false);
});
