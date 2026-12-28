import { Chess, type Color, type Move, type Square } from "chess.js";
import type { BoardViewport } from "@/lib/boardRegion";
import { inBoardRegion, pickDefenderUci } from "@/lib/boardRegion";
import { formatUci, parseUciMove } from "@/lib/chessMoves";
import type { MiniWinRule } from "@/lib/play/learningPath";
import { isPromotionPiece, playUserMove } from "@/lib/promotion";

export type MiniGameOutcome = {
  winner: Color | "draw";
  reason: string;
};

/** Capture / pawn-race keep kings off the visible board for chess.js — check must not lock play. */
export function miniIgnoresCheck(rule: MiniWinRule) {
  return rule === "capture-all" || rule === "pawn-race";
}

type UglyMove = {
  color: Color;
  from: number;
  to: number;
  piece: string;
  captured?: string;
  promotion?: string;
  flags: number;
};

function ox88ToSquare(sq: number): Square {
  const file = sq & 0xf;
  const rank = 8 - (sq >> 4);
  return `${"abcdefgh"[file]}${rank}` as Square;
}

function listPseudoLegal(chess: Chess, square?: Square): UglyMove[] {
  // chess.js keeps kings required for FEN; capture/pawn-race hide them off-board
  // and need pseudo-legal moves so check against those kings does not freeze play.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (chess as any)._moves({ legal: false, square }) as UglyMove[];
}

/** Verbose-style moves that ignore king safety (for hidden-king mini games). */
export function listIgnoreCheckMoves(
  chess: Chess,
  opts?: { square?: Square },
): Array<{ from: Square; to: Square; captured?: string; promotion?: string; color: Color }> {
  return listPseudoLegal(chess, opts?.square).map((m) => ({
    from: ox88ToSquare(m.from),
    to: ox88ToSquare(m.to),
    captured: m.captured,
    promotion: m.promotion,
    color: m.color,
  }));
}

/**
 * Apply a move. When `ignoreCheck` is set, allow leaving the (hidden) king in check —
 * required for 4×8 capture and pawn race.
 */
export function playMiniMove(
  chess: Chess,
  move: { from: Square; to: Square; promotion?: string },
  ignoreCheck: boolean,
): Move | { from: Square; to: Square; san: string; captured?: string; promotion?: string; color: Color } | null {
  if (!ignoreCheck) return playUserMove(chess, move);

  // Never treat a bare / invalid promotion letter as real — that rejected bot captures.
  const wantPromo = isPromotionPiece(move.promotion) ? move.promotion : undefined;
  const candidates = listPseudoLegal(chess);
  const match = candidates.find((m) => {
    if (ox88ToSquare(m.from) !== move.from || ox88ToSquare(m.to) !== move.to) return false;
    if (m.promotion) return m.promotion === wantPromo;
    return !wantPromo;
  });
  if (!match) return null;
  if (match.promotion && !wantPromo) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (chess as any)._makeMove(match);
  const from = ox88ToSquare(match.from);
  const to = ox88ToSquare(match.to);
  return {
    from,
    to,
    san: formatUci({ from, to, promotion: match.promotion }),
    captured: match.captured,
    promotion: match.promotion,
    color: match.color,
  };
}

function countSidePieces(chess: Chess, color: Color, viewport: BoardViewport) {
  let count = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color) continue;
      if (cell.type === "k") continue;
      if (!inBoardRegion(cell.square, viewport)) continue;
      count += 1;
    }
  }
  return count;
}

function sideReachedPromoRank(chess: Chess, color: Color, viewport: BoardViewport) {
  const promoRank = color === "w" ? "8" : "1";
  for (const row of chess.board()) {
    for (const cell of row) {
      // After promotion the piece is no longer a pawn — any non-king on the
      // last rank in-region means that side won the race.
      if (!cell || cell.color !== color || cell.type === "k") continue;
      if (!inBoardRegion(cell.square, viewport)) continue;
      if (cell.square[1] === promoRank) return true;
    }
  }
  return false;
}

export function evaluateMiniGame(
  chess: Chess,
  rule: MiniWinRule,
  viewport: BoardViewport,
): MiniGameOutcome | null {
  if (rule === "pawn-race") {
    if (sideReachedPromoRank(chess, "w", viewport)) {
      return { winner: "w", reason: "White promoted first" };
    }
    if (sideReachedPromoRank(chess, "b", viewport)) {
      return { winner: "b", reason: "Black promoted first" };
    }
    const blocked = pawnRaceNoMoveOutcome(chess, viewport);
    if (blocked) return blocked;
    return null;
  }

  if (rule === "capture-all") {
    if (countSidePieces(chess, "b", viewport) === 0) {
      return { winner: "w", reason: "All black pieces captured" };
    }
    if (countSidePieces(chess, "w", viewport) === 0) {
      return { winner: "b", reason: "All white pieces captured" };
    }
    return null;
  }

  if (chess.isCheckmate()) {
    return { winner: chess.turn() === "w" ? "b" : "w", reason: "Checkmate" };
  }
  if (chess.isStalemate() || chess.isDraw()) {
    return { winner: "draw", reason: "Draw" };
  }
  return null;
}

function countPawns(chess: Chess, color: Color, viewport: BoardViewport) {
  let count = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color || cell.type !== "p") continue;
      if (!inBoardRegion(cell.square, viewport)) continue;
      count += 1;
    }
  }
  return count;
}

function pawnRaceMoves(chess: Chess, viewport: BoardViewport, color: Color) {
  return regionMoves(chess, viewport, color, true).filter((m) => chess.get(m.from)?.type === "p");
}

function pawnRaceNoMoveOutcome(
  chess: Chess,
  viewport: BoardViewport,
): MiniGameOutcome | null {
  const color = chess.turn();
  const opponent = color === "w" ? "b" : "w";
  const moves = pawnRaceMoves(chess, viewport, color);
  if (moves.length) return null;

  if (countPawns(chess, opponent, viewport) === 0) {
    return { winner: "draw", reason: "Both sides blocked" };
  }
  return {
    winner: opponent,
    reason: color === "w" ? "White pawns blocked" : "Black pawns blocked",
  };
}

function regionMoves(
  chess: Chess,
  viewport: BoardViewport,
  color: Color,
  ignoreCheck: boolean,
) {
  const raw = ignoreCheck
    ? listIgnoreCheckMoves(chess)
    : (chess.moves({ verbose: true }) as Move[]).map((m) => ({
        from: m.from,
        to: m.to,
        captured: m.captured,
        promotion: m.promotion,
        color: m.color,
      }));

  return raw.filter(
    (m) =>
      m.color === color &&
      chess.get(m.from)?.type !== "k" &&
      inBoardRegion(m.from, viewport) &&
      inBoardRegion(m.to, viewport),
  );
}

function toUci(m: { from: string; to: string; promotion?: string }, defaultPromo?: string) {
  if (m.promotion) return formatUci(m);
  if (defaultPromo && isPromotionPiece(defaultPromo)) {
    return formatUci({ ...m, promotion: defaultPromo });
  }
  return formatUci(m);
}

function pickPawnRaceMove(chess: Chess, viewport: BoardViewport, color: Color) {
  const moves = pawnRaceMoves(chess, viewport, color);
  if (!moves.length) return null;

  const promoRank = color === "w" ? 8 : 1;
  const promo = moves.find((m) => Number(m.to[1]) === promoRank);
  if (promo) return toUci(promo, "q");

  const captures = moves.filter((m) => m.captured);
  if (captures.length) {
    const best = captures.sort((a, b) => Number(b.to[1]) - Number(a.to[1]))[0];
    return toUci(best);
  }

  const advance = moves.sort((a, b) => {
    const ar = color === "w" ? Number(a.to[1]) : -Number(a.to[1]);
    const br = color === "w" ? Number(b.to[1]) : -Number(b.to[1]);
    return br - ar;
  })[0];
  return toUci(advance);
}

function pickCaptureMove(chess: Chess, viewport: BoardViewport, color: Color) {
  const moves = regionMoves(chess, viewport, color, true);
  // Do not fall back to legal-only pickDefenderUci — that can return off-board
  // king moves while ignore-check region play is empty, then fail to apply.
  if (!moves.length) return null;

  const captures = moves.filter((m) => m.captured);
  if (captures.length) {
    const value: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    captures.sort(
      (a, b) => (value[b.captured ?? "p"] ?? 0) - (value[a.captured ?? "p"] ?? 0),
    );
    return toUci(captures[0]);
  }

  const quiet = moves[Math.floor(Math.random() * moves.length)];
  return toUci(quiet);
}

function pickCheckmateMove(chess: Chess, viewport: BoardViewport, color: Color) {
  const moves = regionMoves(chess, viewport, color, false);
  if (!moves.length) return pickDefenderUci(chess.fen(), viewport);

  const fen = chess.fen();
  const mates = moves.filter((m) => {
    const tmp = new Chess(fen);
    try {
      tmp.move({
        from: m.from,
        to: m.to,
        ...(isPromotionPiece(m.promotion) ? { promotion: m.promotion } : {}),
      });
    } catch {
      return false;
    }
    return tmp.isCheckmate();
  });
  if (mates.length) return toUci(mates[0]);

  const checks = moves.filter((m) => {
    const tmp = new Chess(fen);
    try {
      tmp.move({
        from: m.from,
        to: m.to,
        ...(isPromotionPiece(m.promotion) ? { promotion: m.promotion } : {}),
      });
    } catch {
      return false;
    }
    return tmp.inCheck();
  });
  if (checks.length) {
    const best = checks[Math.floor(Math.random() * checks.length)];
    return toUci(best);
  }

  const quiet = moves[Math.floor(Math.random() * moves.length)];
  return toUci(quiet);
}

export function pickMiniOpponentMove(
  fen: string,
  rule: MiniWinRule,
  viewport: BoardViewport,
): string | null {
  const chess = new Chess(fen);
  const color = chess.turn();

  if (rule === "pawn-race") {
    return pickPawnRaceMove(chess, viewport, color);
  }

  if (rule === "checkmate") {
    return pickCheckmateMove(chess, viewport, color);
  }

  return pickCaptureMove(chess, viewport, color);
}

export function applyUci(fen: string, uci: string, ignoreCheck = false) {
  const parsed = parseUciMove(uci);
  if (!parsed) return null;
  const chess = new Chess(fen);
  const move = playMiniMove(chess, parsed, ignoreCheck);
  if (!move) return null;
  return { chess, move };
}
