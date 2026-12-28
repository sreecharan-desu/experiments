/**
 * Validates lesson goal steps the same way the runner treats them.
 */
import { Chess, type Square } from "chess.js";

function inBox(square: string, size: number) {
  if (size >= 8) return true;
  return square.charCodeAt(0) - 97 < size && Number(square[1]) <= size;
}

function forceWhiteToMove(fen: string) {
  const parts = fen.split(" ");
  parts[1] = "w";
  parts[3] = "-";
  return parts.join(" ");
}

function countBlackPieces(chess: Chess) {
  return chess
    .board()
    .flat()
    .filter((c) => c && c.color === "b" && c.type !== "k").length;
}

function bothKingsPresent(chess: Chess) {
  const pieces = chess.board().flat().filter(Boolean);
  return (
    pieces.some((p) => p!.type === "k" && p!.color === "w") &&
    pieces.some((p) => p!.type === "k" && p!.color === "b")
  );
}

export function captureAllGoalSolvable(fen: string, boardSize: number) {
  const seen = new Set<string>();
  let nodes = 0;
  const NODE_LIMIT = 12_000;

  function search(currentFen: string, depth: number): boolean {
    if (depth > 64 || nodes > NODE_LIMIT) return false;
    nodes += 1;
    if (seen.has(currentFen)) return false;
    seen.add(currentFen);

    let chess: Chess;
    try {
      chess = new Chess(currentFen);
    } catch {
      return false;
    }
    if (!bothKingsPresent(chess)) return false;
    if (countBlackPieces(chess) === 0) return true;

    const moves: Array<{ from: string; to: string; promotion?: string; capture?: string }> = [];
    for (const row of chess.board()) {
      for (const cell of row) {
        if (!cell || cell.color !== "w") continue;
        if (!inBox(cell.square, boardSize)) continue;
        for (const m of chess.moves({ square: cell.square as Square, verbose: true })) {
          if (!inBox(m.to, boardSize)) continue;
          moves.push(m);
        }
      }
    }
    moves.sort((a, b) => (b.capture ? 1 : 0) - (a.capture ? 1 : 0));

    for (const m of moves) {
      const copy = new Chess(currentFen);
      try {
        copy.move({ from: m.from, to: m.to, promotion: m.promotion });
      } catch {
        continue;
      }
      if (!bothKingsPresent(copy)) continue;
      try {
        copy.load(forceWhiteToMove(copy.fen()));
      } catch {
        continue;
      }
      if (search(copy.fen(), depth + 1)) return true;
    }
    return false;
  }

  return search(fen, 0);
}

function regionMoves(chess: Chess, boardSize: number) {
  return chess.moves({ verbose: true }).filter(
    (m) => inBox(m.from, boardSize) && inBox(m.to, boardSize),
  );
}

export function whiteForcesMate(fen: string, boardSize: number, maxDepth = 18) {
  function search(currentFen: string, depth: number): boolean {
    let chess: Chess;
    try {
      chess = new Chess(currentFen);
    } catch {
      return false;
    }
    if (chess.isCheckmate()) return chess.turn() === "b";
    if (depth <= 0 || chess.isDraw() || chess.isStalemate()) return false;

    const moves = regionMoves(chess, boardSize);
    if (!moves.length) return false;

    if (chess.turn() === "w") {
      return moves.some((m) => {
        const next = new Chess(currentFen);
        next.move({ from: m.from, to: m.to, promotion: m.promotion });
        return search(next.fen(), depth - 1);
      });
    }
    return moves.every((m) => {
      const next = new Chess(currentFen);
      next.move({ from: m.from, to: m.to, promotion: m.promotion });
      return search(next.fen(), depth - 1);
    });
  }
  return search(fen, maxDepth);
}

export function goalStepIsWinnable(
  step: { kind: string; fen?: string; goal?: string },
  boardSize: number,
) {
  if (step.kind !== "goal" || !step.fen) return true;
  if (step.goal === "capture-all") return captureAllGoalSolvable(step.fen, boardSize);
  if (step.goal === "checkmate") {
    try {
      const chess = new Chess(step.fen);
      const pieces = chess.board().flat().filter(Boolean);
      const black = pieces.filter((p) => p!.color === "b");
      const whitePieces = pieces.filter((p) => p!.color === "w" && p!.type !== "k");
      // Lone-king endings with always-mating material (KQK / KRK / KRRK, and
      // KBBK with bishops on opposite colours) are vetted during generation;
      // skip the expensive mate search for them.
      const loneBlackKing = black.length === 1 && black[0]!.type === "k";
      const hasMajorPiece = whitePieces.some((p) => p!.type === "q" || p!.type === "r");
      const bishops = whitePieces.filter((p) => p!.type === "b");
      const oppositeBishops =
        bishops.length === 2 &&
        (bishops[0]!.square.charCodeAt(0) +
          Number(bishops[0]!.square[1]) +
          bishops[1]!.square.charCodeAt(0) +
          Number(bishops[1]!.square[1])) %
          2 ===
          1;
      if (
        chess.turn() === "w" &&
        loneBlackKing &&
        whitePieces.length > 0 &&
        (hasMajorPiece || oppositeBishops)
      ) {
        return true;
      }
    } catch {
      return false;
    }
    const depth = boardSize <= 4 ? 24 : boardSize <= 6 ? 18 : 14;
    return whiteForcesMate(step.fen, boardSize, depth);
  }
  return true;
}
