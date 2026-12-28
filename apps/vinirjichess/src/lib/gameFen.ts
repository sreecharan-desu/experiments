import { Chess } from "chess.js";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function looksLikeFen(value: string) {
  const parts = value.trim().split(/\s+/);
  return parts[0]?.includes("/") && parts[0].split("/").length === 8;
}

/** Final position for a stored game, or the starting board if nothing usable exists. */
export function finalFenFromStored(game: {
  fen?: string;
  pgn?: string;
  sans?: string[];
  moves?: Array<{ san?: string; from?: string; to?: string; promotion?: string }>;
}): string {
  if (game.fen && looksLikeFen(game.fen)) return game.fen;

  if (game.pgn) {
    try {
      const chess = new Chess();
      chess.loadPgn(game.pgn);
      return chess.fen();
    } catch {
      /* try moves next */
    }
  }


  if (game.sans?.length) {
    try {
      const chess = new Chess();
      for (const san of game.sans) chess.move(san);
      return chess.fen();
    } catch {
      /* try moves next */
    }
  }

  if (game.moves?.length) {
    try {
      const chess = new Chess();
      for (const move of game.moves) {
        if (move.san) {
          chess.move(move.san);
          continue;
        }
        if (move.from && move.to) {
          chess.move({
            from: move.from as `${string}${string}`,
            to: move.to as `${string}${string}`,
            ...(move.promotion ? { promotion: move.promotion } : {}),
          });
        }
      }
      return chess.fen();
    } catch {
      /* fall through */
    }
  }

  return START_FEN;
}
