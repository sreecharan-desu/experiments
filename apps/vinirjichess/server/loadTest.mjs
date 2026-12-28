/**
 * In-memory boards for proving capacity on the live box.
 * Never writes to Dynamo. Auth is `loadtest:${WS_INTERNAL_SECRET}`.
 */

export const LOAD_PREFIX = "loadtest_";

export function isLoadTestUid(uid) {
  return typeof uid === "string" && /^loadtest_[wb]_\d+$/.test(uid);
}

export function isLoadTestGameId(gameId) {
  return typeof gameId === "string" && gameId.startsWith(LOAD_PREFIX);
}

export function loadTestPairing(i) {
  const n = Number(i);
  return {
    tournamentId: "loadtest",
    round: 1,
    boardNumber: n,
    whiteUserId: `loadtest_w_${n}`,
    whiteUsername: `w${n}`,
    blackUserId: `loadtest_b_${n}`,
    blackUsername: `b${n}`,
    gameId: `${LOAD_PREFIX}${n}`,
    timeControl: { initial: 600_000, increment: 0 },
    ephemeral: true,
  };
}
