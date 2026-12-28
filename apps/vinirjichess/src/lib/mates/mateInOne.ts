import { Chess, type Square } from "chess.js";
import { playUserMove } from "@/lib/promotion";
import { PUZZLE_MODES } from "@/server/types/Puzzle";
import packed from "./mateInOneData.json" with { type: "json" };
import type { MatePuzzle } from "./playLine";

export type { MatePuzzle } from "./playLine";

export type MateInOnePuzzle = MatePuzzle;

export type MateTrainerMode = "learn" | "mix" | "storm";
export type MateInOneMode = MateTrainerMode;

export type MateMoveResult =
  | { legal: false }
  | { legal: true; fen: string; san: string; mate: boolean; uci: string; promotion?: string };

type Packed = [fen: string, solution: string];

const SETS = packed as {
  easy: Packed[];
  polgar: Packed[];
  tough: Packed[];
  /** ChessBase “different checkmates” one-movers. */
  checkmates?: Packed[];
};

export const MATE_STORM_DURATION_MS = PUZZLE_MODES.storm.durationMs;
export const MATE_STORM_PENALTY_MS = PUZZLE_MODES.storm.penaltyMs;
export const MATE_STORM_COMBO_EVERY = PUZZLE_MODES.storm.comboEvery;
export const MATE_STORM_COMBO_BONUS_MS = PUZZLE_MODES.storm.comboBonusMs;

function unpack(prefix: string, rows: Packed[]): MateInOnePuzzle[] {
  return rows.map(([fen, solution], index) => ({
    id: `${prefix}-${index + 1}`,
    fen,
    solution: [solution],
  }));
}

export const MATE_EASY = unpack("easy", SETS.easy);
export const MATE_POLGAR = unpack("polgar", SETS.polgar);
export const MATE_TOUGH = unpack("tough", SETS.tough);
export const MATE_CHECKMATES = unpack("checkmates", SETS.checkmates ?? []);

/** Easy, then the mixed book set, then the hard ones, then ChessBase one-movers. */
export function learnMatePuzzles<T>(easy: T[], polgar: T[], tough: T[], checkmates: T[] = []): T[] {
  return [...easy, ...polgar, ...tough, ...checkmates];
}

/**
 * Mixed set: easy 1–20, mix 1–100, rest of easy, rest of mix, then all tough,
 * then ChessBase checkmate one-movers.
 */
export function mixMatePuzzles<T>(easy: T[], polgar: T[], tough: T[], checkmates: T[] = []): T[] {
  return [
    ...easy.slice(0, 20),
    ...polgar.slice(0, 100),
    ...easy.slice(20),
    ...polgar.slice(100),
    ...tough,
    ...checkmates,
  ];
}

export const MATE_LEARN = learnMatePuzzles(MATE_EASY, MATE_POLGAR, MATE_TOUGH, MATE_CHECKMATES);
export const MATE_MIX = mixMatePuzzles(MATE_EASY, MATE_POLGAR, MATE_TOUGH, MATE_CHECKMATES);

export function puzzlesForMode(mode: MateInOneMode): MateInOnePuzzle[] {
  return mode === "learn" ? MATE_LEARN : MATE_MIX;
}

export function shuffleMatePuzzles<T>(items: T[], rng: () => number = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * Play the solver's move. Promotion requires the piece they picked — never
 * default to queen, and never swap in a different piece that also mates.
 */
export function tryMateMove(
  fen: string,
  from: Square,
  to: Square,
  promotion?: string,
): MateMoveResult {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return { legal: false };
  }

  const move = playUserMove(chess, { from, to, promotion });
  if (!move) return { legal: false };
  return {
    legal: true,
    fen: chess.fen(),
    san: move.san,
    mate: chess.isCheckmate(),
    uci: `${move.from}${move.to}${move.promotion || ""}`,
    promotion: move.promotion,
  };
}

export function formatMateClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function mateStormBarPercent(timeLeft: number, duration = MATE_STORM_DURATION_MS) {
  if (duration <= 0) return 0;
  return Math.min(100, Math.max(0, 100 * (1 - timeLeft / duration)));
}

export function isMateTrainerMode(value: string): value is MateTrainerMode {
  return value === "learn" || value === "mix" || value === "storm";
}

export function isMateInOneMode(value: string): value is MateInOneMode {
  return isMateTrainerMode(value);
}
