export type RatingCategory = "bullet" | "blitz" | "rapid" | "classical";

export interface TimeControl {
  /** Base time in milliseconds. */
  initial: number;
  /** Increment per move in milliseconds. */
  increment: number;
}

/**
 * Maps a time control onto a rating bucket using the usual estimate of a
 * 40-move game.
 *
 * Untimed games fall back to rapid rather than classical: games against the
 * computer have never had a clock, and they have always counted towards the
 * rapid rating. Moving them would rewrite every existing player's ratings.
 */
export function ratingCategory(tc: TimeControl | null | undefined): RatingCategory {
  if (!tc || (tc.initial === 0 && tc.increment === 0)) return "rapid";

  const estimate = tc.initial + tc.increment * 40;
  if (estimate < 3 * 60_000) return "bullet";
  if (estimate < 10 * 60_000) return "blitz";
  if (estimate < 30 * 60_000) return "rapid";
  return "classical";
}

export function timeControlLabel(tc: TimeControl | null | undefined) {
  if (!tc || (tc.initial === 0 && tc.increment === 0)) return "No clock";
  const minutes = Math.round(tc.initial / 60_000);
  const inc = Math.round(tc.increment / 1000);
  return inc > 0 ? `${minutes} | ${inc}` : `${minutes} min`;
}

/** Time controls offered when starting a game against the computer. */
export const COMPUTER_TIME_CONTROLS: { label: string; value: TimeControl }[] = [
  { label: "No clock", value: { initial: 0, increment: 0 } },
  { label: "3 min (Blitz)", value: { initial: 180_000, increment: 0 } },
  { label: "10 min (Rapid)", value: { initial: 600_000, increment: 0 } },
  { label: "30 min (Classical)", value: { initial: 1_800_000, increment: 0 } },
];
