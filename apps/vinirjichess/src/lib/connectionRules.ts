/**
 * Mirrors server/connectionRules.mjs so the web app can expire unstarted
 * pairings with the same numbers the live server uses.
 */

export function speedOf(tc: { initial: number; increment: number }) {
  const estimate = (tc?.initial ?? 0) + (tc?.increment ?? 0) * 40;
  if (estimate < 30_000) return "ultraBullet" as const;
  if (estimate < 3 * 60_000) return "bullet" as const;
  if (estimate < 10 * 60_000) return "blitz" as const;
  if (estimate < 30 * 60_000) return "rapid" as const;
  return "classical" as const;
}

export function timeForFirstMoveMs(tc: { initial: number; increment: number }) {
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

export function disconnectTimeoutMs(tc: { initial: number; increment: number }) {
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

export function noShowTimeoutMs(tc: { initial: number; increment: number }) {
  return Math.max(timeForFirstMoveMs(tc) * 2, 30_000);
}

export function autoClaimTimeoutMs(tc: { initial: number; increment: number }) {
  return disconnectTimeoutMs(tc) * 2;
}

export function pairingAbandonMs(tc: { initial: number; increment: number }) {
  return noShowTimeoutMs(tc) * 2;
}
