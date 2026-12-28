/**
 * Lichess-style live-game timeouts (from lila Game.scala + RoundSocket.scala).
 *
 * Tournament games are mandatory: players cannot abort. A missed first move
 * is a no-start win for the opponent, not an abort. Disconnects never resign
 * immediately — the gone player may rejoin until a claim or auto-resign.
 */

export function speedOf(tc) {
  const estimate = (tc?.initial ?? 0) + (tc?.increment ?? 0) * 40;
  if (estimate < 30_000) return "ultraBullet";
  if (estimate < 3 * 60_000) return "bullet";
  if (estimate < 10 * 60_000) return "blitz";
  if (estimate < 30 * 60_000) return "rapid";
  return "classical";
}

/** Seconds white (then black) have to play their first move in a tournament. */
export function timeForFirstMoveMs(tc) {
  switch (speedOf(tc)) {
    case "ultraBullet":
      return 11_000;
    case "bullet":
      return 16_000;
    case "blitz":
      return 21_000;
    case "rapid":
      return 25_000;
    default:
      return 30_000;
  }
}

/**
 * Grace after the last socket drops before the opponent may claim.
 * Base 30s × speed: bullet 1×, blitz 2×, rapid 4×, classical 10×.
 */
export function disconnectTimeoutMs(tc) {
  const base = 30_000;
  switch (speedOf(tc)) {
    case "classical":
      return base * 10;
    case "rapid":
      return base * 4;
    case "blitz":
      return base * 2;
    default:
      return base;
  }
}

/** How long a seated player waits for the opponent to sit. */
export function noShowTimeoutMs(tc) {
  return Math.max(timeForFirstMoveMs(tc) * 2, 30_000);
}

/** After this the gone player is auto-resigned so the Swiss round can move on. */
export function autoClaimTimeoutMs(tc) {
  return disconnectTimeoutMs(tc) * 2;
}

/**
 * Pairings nobody ever started: abandon so auto-advance is not stuck.
 * Only used when the live room never marked the board started.
 */
export function pairingAbandonMs(tc) {
  return noShowTimeoutMs(tc) * 2;
}
