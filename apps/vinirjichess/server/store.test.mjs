import test from "node:test";
import assert from "node:assert/strict";
import {
  savedGameMatchesPairing,
  canPlayTeamFriendly,
  friendlyGameToPairing,
} from "./store.mjs";

const pairing = {
  whiteUserId: "user_a",
  blackUserId: "bot_b",
};

test("savedGameMatchesPairing accepts the current pairing", () => {
  assert.equal(
    savedGameMatchesPairing(
      { white: { id: "user_a" }, black: { id: "bot_b" } },
      pairing,
    ),
    true,
  );
});

test("savedGameMatchesPairing rejects a stale board reuse", () => {
  assert.equal(
    savedGameMatchesPairing(
      { white: { id: "bot_x" }, black: { id: "bot_y" } },
      pairing,
    ),
    false,
  );
});

test("canPlayTeamFriendly allows seated players only", () => {
  const game = {
    kind: "team_friendly",
    whiteUserId: "u1",
    blackUserId: "u2",
  };
  assert.equal(canPlayTeamFriendly("u1", game), true);
  assert.equal(canPlayTeamFriendly("u3", game), false);
});

test("friendlyGameToPairing builds a synthetic tournament pairing", () => {
  const pairingOut = friendlyGameToPairing({
    gameId: "team_t1_req1",
    teamId: "t1",
    playRequestId: "req1",
    whiteUserId: "u1",
    blackUserId: "u2",
    whiteUsername: "Alice",
    blackUsername: "Bob",
    timeControl: { initial: 600_000, increment: 0 },
  });
  assert.equal(pairingOut.teamFriendly, true);
  assert.equal(pairingOut.whiteUserId, "u1");
  assert.equal(pairingOut.gameId, "team_t1_req1");
  assert.equal(pairingOut.timeControl.initial, 600_000);
});
