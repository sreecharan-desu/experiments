import { Chess, type Square } from "chess.js";
import type { MatePuzzle } from "./playLine";

export type MateTrainerProgress = {
  learnIndex: number;
  mixIndex: number;
  learnPly: number;
  mixPly: number;
  learnFurthest: number;
  mixFurthest: number;
  stormBest: number;
};

export const DEFAULT_MATE_TRAINER_PROGRESS: MateTrainerProgress = {
  learnIndex: 0,
  mixIndex: 0,
  learnPly: 0,
  mixPly: 0,
  learnFurthest: 0,
  mixFurthest: 0,
  stormBest: 0,
};

export function normalizeMateProgress(
  raw: Partial<MateTrainerProgress> | null | undefined,
): MateTrainerProgress {
  const next = { ...DEFAULT_MATE_TRAINER_PROGRESS, ...raw };
  next.learnFurthest = Math.max(next.learnFurthest ?? 0, next.learnIndex ?? 0);
  next.mixFurthest = Math.max(next.mixFurthest ?? 0, next.mixIndex ?? 0);
  return next;
}

export function clampMateIndex(index: number, length: number) {
  if (length <= 0) return 0;
  if (index < 0) return 0;
  if (index > length) return length;
  return index;
}

/** First unsolved puzzle index — also the count of fully completed puzzles. */
export function furthestMateIndex(progress: MateTrainerProgress, mode: "learn" | "mix") {
  if (mode === "learn") return Math.max(progress.learnFurthest ?? 0, progress.learnIndex);
  return Math.max(progress.mixFurthest ?? 0, progress.mixIndex);
}

/** Parse a 1-based puzzle number into a 0-based index inside the set. */
export function mateJumpToIndex(raw: string | number, length: number): number | null {
  if (length <= 0) return null;
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw).trim(), 10);
  if (!Number.isFinite(n)) return null;
  const oneBased = Math.trunc(n);
  if (oneBased < 1) return 0;
  if (oneBased > length) return length - 1;
  return oneBased - 1;
}

export function plyForMode(progress: MateTrainerProgress, mode: "learn" | "mix") {
  return mode === "learn" ? progress.learnPly : progress.mixPly;
}

export function canReviewMateNext(cursor: number, _furthest: number, pathLength: number) {
  if (pathLength <= 0) return false;
  return cursor < pathLength - 1;
}

export function canReviewMatePrev(cursor: number) {
  return cursor > 0;
}

/** Replay solver/opponent plies from the puzzle start through `ply` solver steps. */
export function fenAtMatePly(
  puzzle: MatePuzzle,
  ply: number,
): { fen: string; lastMove: { from: Square; to: Square } | null; ply: number } {
  const chess = new Chess(puzzle.fen);
  let lastMove: { from: Square; to: Square } | null = null;
  const capped = Math.max(0, Math.min(ply, puzzle.solution.length));
  for (let i = 0; i < capped; i += 1) {
    const uci = puzzle.solution[i];
    if (!uci) break;
    try {
      const move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || "q",
      });
      if (!move) break;
      lastMove = { from: move.from as Square, to: move.to as Square };
    } catch {
      break;
    }
  }
  return { fen: chess.fen(), lastMove, ply: capped };
}
