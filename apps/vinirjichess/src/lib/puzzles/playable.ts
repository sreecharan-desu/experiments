import { Chess, type Color, type Square } from "chess.js";
import type { PuzzleMode } from "@/server/types/Puzzle";

export function uciParts(uci: string | undefined) {
  if (!uci || uci.length < 4) return null;
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: uci[4] || "q",
  };
}

export function kingSquare(chess: Chess, color: Color): Square | null {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === "k" && cell.color === color) return cell.square;
    }
  }
  return null;
}

/**
 * True when the side to move is already attacking the other king.
 * That FEN is illegal — the previous player would have been in check — and
 * chess.js still lets you move (even capturing the king).
 */
export function alreadyGivingCheck(chess: Chess): boolean {
  const opponent: Color = chess.turn() === "w" ? "b" : "w";
  const king = kingSquare(chess, opponent);
  if (!king) return true;
  try {
    return chess.isAttacked(king, chess.turn());
  } catch {
    return true;
  }
}

/** Mate, stalemate, missing king, or already checking on our turn. */
export function puzzlePositionIsOver(chess: Chess): boolean {
  try {
    if (chess.isCheckmate() || chess.isStalemate()) return true;
  } catch {
    return true;
  }
  return alreadyGivingCheck(chess);
}

export function fenIsReadyPuzzleStart(fen: string): boolean {
  try {
    const chess = new Chess(fen);
    if (puzzlePositionIsOver(chess)) return false;
    return chess.moves().length > 0;
  } catch {
    return false;
  }
}

/** SAN for a UCI move from this FEN, or null if the line is broken. */
export function sanFromUci(fen: string, uci: string | undefined) {
  const parts = uciParts(uci);
  if (!parts) return null;
  try {
    const chess = new Chess(fen);
    const move = chess.move({
      from: parts.from,
      to: parts.to,
      promotion: parts.promotion,
    });
    return move?.san ?? null;
  } catch {
    return null;
  }
}

export function puzzleIsPlayable(puzzle: { fen?: string; solution?: string[] }) {
  if (!puzzle.fen || !puzzle.solution?.[0]) return false;
  try {
    const chess = new Chess(puzzle.fen);
    const pieces = chess.board().flat().filter(Boolean);
    if (pieces.length < 3) return false;
    if (!fenIsReadyPuzzleStart(puzzle.fen)) return false;
    return Boolean(sanFromUci(puzzle.fen, puzzle.solution[0]));
  } catch {
    return false;
  }
}

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function material(chess: Chess, color: Color) {
  return chess
    .board()
    .flat()
    .filter((c) => c && c.color === color)
    .reduce((sum, c) => sum + VALUES[c!.type], 0);
}

/** Full solution line must replay legally and win material or mate. */
export function puzzleSolutionIsValid(puzzle: { fen?: string; solution?: string[]; themes?: string[] }) {
  if (!puzzleIsPlayable(puzzle)) return false;
  if (!puzzle.fen || !puzzle.solution?.length) return false;

  let chess: Chess;
  try {
    chess = new Chess(puzzle.fen);
  } catch {
    return false;
  }

  const solver = chess.turn();
  const before = material(chess, solver) - material(chess, solver === "w" ? "b" : "w");
  if (puzzle.solution.length % 2 === 0 && puzzle.solution.length !== 2) return false;

  for (let i = 0; i < puzzle.solution.length; i += 1) {
    const uci = puzzle.solution[i];
    const expected = i % 2 === 0 ? solver : solver === "w" ? "b" : "w";
    if (chess.turn() !== expected) return false;
    const parts = uciParts(uci);
    if (!parts) return false;
    try {
      if (!chess.move({ from: parts.from, to: parts.to, promotion: parts.promotion })) return false;
    } catch {
      return false;
    }
  }

  const mate = chess.isCheckmate();
  const after = material(chess, solver) - material(chess, solver === "w" ? "b" : "w");
  if (!mate && after - before <= 0) return false;
  if ((puzzle.themes ?? []).some((t) => String(t).toLowerCase().includes("mate")) && !mate) {
    return false;
  }
  return true;
}

const THEME_HINT: Record<string, string> = {
  backRankMate: "Look for mate on the back rank.",
  mateIn1: "There is a mate in one.",
  mateIn2: "There is a mate in two.",
  fork: "One move can attack two things.",
  knightFork: "A knight can attack two pieces at once.",
  hangingPiece: "A piece is hanging — take it.",
  pin: "A piece cannot move without exposing something behind it.",
  skewer: "Check through a valuable piece to win the one behind it.",
  exchange: "Trade a cheaper piece for a more valuable one.",
  sacrifice: "Give a piece to force a win.",
  discoveredAttack: "Move one piece to uncover an attack from another.",
  deflection: "Force a defender off a key square.",
  attraction: "Pull a piece onto a square where it can be punished.",
  queenEndgame: "The queen wins this.",
  rookEndgame: "The rook wins this.",
  bishop: "Use the bishop.",
  rook: "Use the rook.",
  opposition: "Take the opposition with the king, then mate.",
};

export function hintFromThemes(themes: string[] | undefined) {
  for (const theme of themes ?? []) {
    if (THEME_HINT[theme]) return THEME_HINT[theme];
  }
  return null;
}

/** Active color in a FEN string — who must move in the puzzle position. */
export function sideToMoveFromFen(fen: string): Color {
  return fen.split(/\s+/)[1] === "b" ? "b" : "w";
}

export function filterPuzzlesBySideToMove<T extends { fen: string }>(
  items: T[],
  side: Color,
): T[] {
  return items.filter((item) => sideToMoveFromFen(item.fen) === side);
}

/** Timed puzzle runs that auto-advance and keep one side to move for the whole run. */
export function isTimedPuzzleStorm(mode: PuzzleMode): boolean {
  return mode === "storm" || mode === "jet";
}
