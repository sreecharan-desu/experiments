import { Chess, type Square } from "chess.js";
import { MAX_MOVES_PER_GAME } from "@/lib/constants";

const SQUARE_RE = /^[a-h][1-8]$/;
const PROMOTION_RE = /^[qrbn]$/;
const SAN_RE = /^[NBRQKOa-h1-8x+#=\-]+$/;

export type StoredMove = {
  san: string;
  from?: string;
  to?: string;
  promotion?: string;
  moveNumber?: number;
  color?: string;
};

export function isBoardSquare(value: string): value is Square {
  return SQUARE_RE.test(value);
}

/** Parse UCI like `b8b7` or `e7e8q` into board squares. */
export function parseUciMove(
  uci?: string | null,
): { from: Square; to: Square; promotion?: string } | null {
  if (!uci) return null;
  const raw = uci.trim().toLowerCase();
  if (raw === "(none)" || raw.length < 4 || raw.length > 5) return null;
  const from = raw.slice(0, 2);
  const to = raw.slice(2, 4);
  const promotion = raw.length === 5 ? raw[4] : undefined;
  if (!isBoardSquare(from) || !isBoardSquare(to) || from === to) return null;
  if (promotion && !PROMOTION_RE.test(promotion)) return null;
  return promotion ? { from, to, promotion } : { from, to };
}

/**
 * Build UCI from coords. Never invents a promotion — only appends when the
 * move actually names q/r/b/n (avoids `a6c5q`-style freezes).
 */
export function formatUci(move: {
  from: string;
  to: string;
  promotion?: string | null;
}): string {
  const from = move.from.trim().toLowerCase();
  const to = move.to.trim().toLowerCase();
  const promo = move.promotion?.trim().toLowerCase();
  if (promo && PROMOTION_RE.test(promo)) return `${from}${to}${promo}`;
  return `${from}${to}`;
}

export function createChess(startFen?: string | null) {
  return startFen ? new Chess(startFen) : new Chess();
}

export function turnFromFen(fen: string): "w" | "b" {
  return fen.split(" ")[1] === "b" ? "b" : "w";
}

export function tryCoordMove(
  game: Chess,
  move: { from: string; to: string; promotion?: string },
) {
  try {
    return game.move({
      from: move.from as Square,
      to: move.to as Square,
      promotion: move.promotion,
    });
  } catch {
    return null;
  }
}

export function toStoredMove(played: {
  san: string;
  from: string;
  to: string;
  promotion?: string;
}): StoredMove {
  return {
    san: played.san,
    from: played.from,
    to: played.to,
    ...(played.promotion ? { promotion: played.promotion } : {}),
  };
}

/** Replay a stored move by squares first so SAN disambiguation cannot desync the game. */
export function playStoredMove(game: Chess, move: StoredMove) {
  if (move.from && move.to) {
    const played = tryCoordMove(game, {
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
    if (played) return played;
  }
  if (!move.san) {
    throw new Error("Illegal move");
  }
  try {
    return game.move(move.san);
  } catch {
    throw new Error(`Illegal move: ${move.san}`);
  }
}

export function replayStoredMoves(moves: StoredMove[], startFen?: string | null) {
  const game = createChess(startFen);
  for (const move of moves) {
    playStoredMove(game, move);
  }
  return game;
}

/** First SAN plus a short Lichess-style line (`2. Nf3 Nc6 3. Bb5`). */
export function describeEngineLine(
  fen: string,
  ucis: Array<string | null | undefined>,
  max = 6,
): { san: string; line: string } | null {
  let game: ReturnType<typeof createChess>;
  try {
    game = createChess(fen);
  } catch {
    return null;
  }
  let moveNumber = Number(fen.split(" ")[5] || 1);
  if (!Number.isFinite(moveNumber) || moveNumber < 1) moveNumber = 1;
  let turn = turnFromFen(fen);
  const parts: string[] = [];
  let firstSan = "";

  for (const raw of ucis) {
    if (parts.length >= max) break;
    if (!raw) continue;
    const parsed = parseUciMove(raw);
    if (!parsed) break;
    const played = tryCoordMove(game, parsed);
    if (!played) break;
    if (!firstSan) firstSan = played.san;
    if (turn === "w") parts.push(`${moveNumber}.${played.san}`);
    else if (parts.length === 0) parts.push(`${moveNumber}...${played.san}`);
    else parts.push(played.san);
    if (turn === "b") moveNumber += 1;
    turn = turn === "w" ? "b" : "w";
  }

  if (!firstSan) return null;
  return { san: firstSan, line: parts.join(" ") };
}

export function sanitizeStoredMoves(
  input: unknown,
): { ok: true; moves: StoredMove[] } | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, error: "Invalid moves array" };
  }
  if (input.length > MAX_MOVES_PER_GAME) {
    return { ok: false, error: "Too many moves" };
  }

  const moves: StoredMove[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Invalid move" };
    }
    const raw = item as Record<string, unknown>;
    if (typeof raw.san !== "string") {
      return { ok: false, error: "Invalid move" };
    }
    const san = raw.san.trim();
    if (!san || san.length > 16 || !SAN_RE.test(san)) {
      return { ok: false, error: "Invalid move" };
    }

    const from = typeof raw.from === "string" ? raw.from.trim().toLowerCase() : "";
    const to = typeof raw.to === "string" ? raw.to.trim().toLowerCase() : "";
    const promotion =
      typeof raw.promotion === "string" ? raw.promotion.trim().toLowerCase() : "";

    if ((from && !to) || (to && !from)) {
      return { ok: false, error: "Invalid move" };
    }
    if (from && (!isBoardSquare(from) || !isBoardSquare(to))) {
      return { ok: false, error: "Invalid move" };
    }
    if (promotion && !PROMOTION_RE.test(promotion)) {
      return { ok: false, error: "Invalid move" };
    }

    moves.push({
      san,
      ...(from && to ? { from, to } : {}),
      ...(promotion ? { promotion } : {}),
    });
  }

  return { ok: true, moves };
}
