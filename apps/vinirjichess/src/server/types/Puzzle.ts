export type PuzzleMode = "rush" | "storm" | "jet";

export interface Puzzle {
  puzzleId: string;
  /** Position with the solver to move. */
  fen: string;
  /**
   * Position before the opponent's setup move (Lichess-style). When present
   * with `opening`, the client shows this FEN then plays `opening` immediately.
   */
  initialFen?: string;
  /** Opponent UCI played from `initialFen` to reach `fen`. */
  opening?: string;
  /** UCI moves alternating solver, opponent, solver, ... */
  solution: string[];
  rating: number;
  themes: string[];
  /** Bucket used to fetch a spread of difficulties without a scan. */
  ratingBand: number;
  source?: "lichess" | "starter" | "generated" | "tactics-pgn" | "bain";
}

export interface PuzzleRun {
  userId: string;
  runId: string;
  mode: PuzzleMode;
  score: number;
  solved: number;
  missed: number;
  bestStreak: number;
  durationMs: number;
  ratingBefore: number;
  ratingAfter: number;
  createdAt: string;
  /** Last puzzle position in the run, for profile thumbnails. */
  lastFen?: string;
}

export interface ModeConfig {
  id: PuzzleMode;
  name: string;
  tagline: string;
  /** Total time on the clock, in milliseconds. */
  durationMs: number;
  /** Wrong answers allowed before the run ends; null means unlimited. */
  strikes: number | null;
  /** Time removed from the clock for a wrong answer. */
  penaltyMs: number;
  /** Time added for a correct answer. */
  bonusMs: number;
  /** Every N correct in a row adds bonus time. 0 disables combos. */
  comboEvery: number;
  comboBonusMs: number;
}

export const PUZZLE_MODES: Record<PuzzleMode, ModeConfig> = {
  rush: {
    id: "rush",
    name: "Vinirji Rush",
    tagline: "Five minutes. Three mistakes and you are out.",
    durationMs: 5 * 60_000,
    strikes: 3,
    penaltyMs: 0,
    bonusMs: 0,
    comboEvery: 0,
    comboBonusMs: 0,
  },
  storm: {
    id: "storm",
    name: "Vinirji Storm",
    tagline: "Three minutes. Mistakes cost time, streaks buy it back.",
    durationMs: 3 * 60_000,
    strikes: null,
    penaltyMs: 10_000,
    bonusMs: 0,
    comboEvery: 5,
    comboBonusMs: 10_000,
  },
  jet: {
    id: "jet",
    name: "Vinirji Jet",
    tagline: "Sixty seconds. Every solve adds two.",
    durationMs: 60_000,
    strikes: null,
    penaltyMs: 5_000,
    bonusMs: 2_000,
    comboEvery: 0,
    comboBonusMs: 0,
  },
};

/** Groups puzzles into 200-point bands. */
export function ratingBandFor(rating: number) {
  return Math.max(0, Math.floor(rating / 200) * 200);
}
