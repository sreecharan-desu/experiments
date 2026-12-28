import { Chess, type Color, type Move, type Square } from "chess.js";

export const PROMOTION_PIECES = ["q", "r", "b", "n"] as const;
export type PromotionPiece = (typeof PROMOTION_PIECES)[number];

export function isPromotionPiece(value?: string | null): value is PromotionPiece {
  return value === "q" || value === "r" || value === "b" || value === "n";
}

/**
 * True promotion check: chess.js lists four moves (Q/R/B/N) when a pawn
 * reaches the last rank. A homemade `to[1] === "8"` test is easy to miss
 * (wrong piece, stale square, teaching boards) and then `promotion || "q"`
 * silently queens.
 */
export function promotionColor(game: Chess, from: Square, to: Square): Color | null {
  try {
    const moves = game.moves({ square: from, verbose: true }) as Move[];
    const hit = moves.find((move) => move.to === to && move.promotion);
    return hit?.color ?? null;
  } catch {
    return null;
  }
}

/** Apply a player move. Promotion moves require an explicit piece — never queen. */
export function playUserMove(
  game: Chess,
  move: { from: Square; to: Square; promotion?: string },
) {
  if (promotionColor(game, move.from, move.to) && !isPromotionPiece(move.promotion)) {
    return null;
  }
  try {
    return game.move({
      from: move.from,
      to: move.to,
      ...(isPromotionPiece(move.promotion) ? { promotion: move.promotion } : {}),
    });
  } catch {
    return null;
  }
}
