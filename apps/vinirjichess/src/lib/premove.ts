import { Chess, type Square } from "chess.js";

export type Premove = {
  from: Square;
  to: Square;
  promotion?: string;
};

/** Swap whose turn it is in a FEN without touching the pieces. */
export function fenWithTurn(fen: string, turn: "w" | "b") {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 2) return fen;
  parts[1] = turn;
  return parts.join(" ");
}

/**
 * Pseudo-legal destinations for a premove: moves that piece would have
 * if it were that colour's turn on the current board.
 */
export function premoveDestinations(
  fen: string,
  from: Square,
  color: "w" | "b",
): Array<{ to: Square; captured: boolean; promotion?: string }> {
  try {
    const clone = new Chess(fenWithTurn(fen, color));
    const moves = clone.moves({ square: from, verbose: true });
    return moves.map((m) => ({
      to: m.to as Square,
      captured: Boolean(m.captured),
      promotion: m.promotion,
    }));
  } catch {
    return [];
  }
}

/** True if this premove is still a legal move in the current position. */
export function isPremoveLegal(fen: string, premove: Premove): boolean {
  try {
    const clone = new Chess(fen);
    const moved = clone.move({
      from: premove.from,
      to: premove.to,
      promotion: (premove.promotion as "q" | "r" | "b" | "n" | undefined) ?? undefined,
    });
    return Boolean(moved);
  } catch {
    return false;
  }
}
