import { Chess, type Square } from "chess.js";
import { sanFromUci, uciParts } from "@/lib/puzzles/playable";
import { tryMateMove } from "./mateInOne";

export type MatePuzzle = {
  id: string;
  fen: string;
  solution: string[];
};

export type MatePlyWrong = {
  kind: "wrong";
  playedSan: string;
  expectedUci: string;
  expectedSan: string;
  from: Square;
  to: Square;
  /** First move of a longer mate, vs a move that should have been mate. */
  missKind: "line" | "mate";
};

export type MatePlyResult =
  | { kind: "illegal" }
  | MatePlyWrong
  | {
      kind: "partial";
      playerFen: string;
      playerLast: { from: Square; to: Square };
      playerSan: string;
      replyFen: string;
      replyLast: { from: Square; to: Square };
      replySan: string;
      nextPly: number;
    }
  | {
      kind: "solved";
      fen: string;
      lastMove: { from: Square; to: Square };
      san: string;
      uci: string;
      promotion?: string;
    };

function playedMatchesExpected(
  expected: string | undefined,
  from: Square,
  to: Square,
  promotion?: string,
) {
  if (!expected) return false;
  const played = `${from}${to}${promotion && promotion !== "q" ? promotion : ""}`;
  return expected.slice(0, 4) === `${from}${to}` || expected === played;
}

function wrongFromExpected(
  fen: string,
  expected: string | undefined,
  playedSan: string,
  missKind: "line" | "mate",
): MatePlyResult {
  const squares = uciParts(expected);
  const answer = sanFromUci(fen, expected);
  if (!squares || !answer || !expected) return { kind: "illegal" };
  return {
    kind: "wrong",
    playedSan,
    expectedUci: expected,
    expectedSan: answer,
    from: squares.from,
    to: squares.to,
    missKind,
  };
}

/**
 * One solver ply. Mate in one is a single ply. Mate in two is ply 0, auto-reply,
 * then ply 2. Any move that checkmates is accepted, including a mate in one on
 * a mate-in-two board.
 */
export function applyPlayerMatePly(args: {
  fen: string;
  solution: string[];
  ply: number;
  from: Square;
  to: Square;
  promotion?: string;
}): MatePlyResult {
  const { fen, solution, ply, from, to, promotion } = args;
  const played = tryMateMove(fen, from, to, promotion);
  if (!played.legal) return { kind: "illegal" };

  if (played.mate) {
    return {
      kind: "solved",
      fen: played.fen,
      lastMove: { from, to },
      san: played.san,
      uci: played.uci,
      promotion: played.promotion,
    };
  }

  const expected = solution[ply];
  const lastSolverPly = ply >= solution.length - 1;
  const missKind: "line" | "mate" = lastSolverPly ? "mate" : "line";

  if (lastSolverPly || !playedMatchesExpected(expected, from, to, promotion)) {
    const miss = wrongFromExpected(fen, expected, played.san, missKind);
    if (miss.kind === "wrong") return miss;
    return {
      kind: "wrong",
      playedSan: played.san,
      expectedUci: expected ?? "",
      expectedSan: expected ?? "",
      from,
      to,
      missKind,
    };
  }

  const replyUci = solution[ply + 1];
  if (!replyUci) {
    return wrongFromExpected(fen, expected, played.san, "mate");
  }

  const after = new Chess(played.fen);
  let reply;
  try {
    reply = after.move({
      from: replyUci.slice(0, 2),
      to: replyUci.slice(2, 4),
      promotion: replyUci[4] || "q",
    });
  } catch {
    reply = null;
  }
  if (!reply) {
    return {
      kind: "solved",
      fen: played.fen,
      lastMove: { from, to },
      san: played.san,
      uci: played.uci,
      promotion: played.promotion,
    };
  }

  return {
    kind: "partial",
    playerFen: played.fen,
    playerLast: { from, to },
    playerSan: played.san,
    replyFen: after.fen(),
    replyLast: {
      from: reply.from as Square,
      to: reply.to as Square,
    },
    replySan: reply.san,
    nextPly: ply + 2,
  };
}

export function lineIsLegalMate(fen: string, solution: string[]): boolean {
  if (solution.length !== 1 && solution.length !== 3) return false;
  try {
    const chess = new Chess(fen);
    for (const uci of solution) {
      const move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || "q",
      });
      if (!move) return false;
    }
    return chess.isCheckmate();
  } catch {
    return false;
  }
}
