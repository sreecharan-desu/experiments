/**
 * Application-wide constants
 */

// ELO Rating System
export const ELO_K_FACTOR = 32;

/**
 * Computer strength for students. Play style lives in computerPersonality.
 * Ratings stay internal; the UI shows Level 1–6.
 */
export const AI_DIFFICULTY_LEVELS = {
  1: { rating: 100, name: "Level 1" },
  2: { rating: 250, name: "Level 2" },
  3: { rating: 400, name: "Level 3" },
  4: { rating: 650, name: "Level 4" },
  5: { rating: 1000, name: "Level 5" },
  6: { rating: 1400, name: "Level 6" },
} as const;

/** Starting rating for new accounts (same as Level 1). */
export const DEFAULT_RATING = 100;

// Game Settings
export const MAX_HINTS_PER_GAME = 3;
/** Same search as live analysis “best” so Hint shows that move. */
export const BEST_MOVE_DEPTH = 12;
export const HINT_ANALYSIS_DEPTH = BEST_MOVE_DEPTH;
/** Deep analysis on the analysis / post-game board. Coach and admin only. */
export const COACH_ANALYSIS_DEPTH = 24;

export function canUseHighEngine(role?: string | null) {
  return role === "coach" || role === "admin";
}

// Time Controls (in milliseconds)
export const TIME_CONTROLS = [
  { label: "1 min", initial: 60_000, increment: 0, category: "Bullet" },
  { label: "1 | 1", initial: 60_000, increment: 1_000, category: "Bullet" },
  { label: "2 | 1", initial: 120_000, increment: 1_000, category: "Bullet" },
  { label: "3 min", initial: 180_000, increment: 0, category: "Blitz" },
  { label: "3 | 2", initial: 180_000, increment: 2_000, category: "Blitz" },
  { label: "5 min", initial: 300_000, increment: 0, category: "Blitz" },
  { label: "10 min", initial: 600_000, increment: 0, category: "Rapid" },
  { label: "15 | 10", initial: 900_000, increment: 10_000, category: "Rapid" },
  { label: "30 min", initial: 1_800_000, increment: 0, category: "Classical" },
] as const;

// Pagination
export const GAMES_PER_PAGE = 20;

// Input Validation
export const MAX_USERNAME_LENGTH = 20;
export const MIN_USERNAME_LENGTH = 3;
export const MAX_NAME_LENGTH = 50;
export const MAX_ORGANIZATION_LENGTH = 100;
export const MAX_MOVES_PER_GAME = 500;
