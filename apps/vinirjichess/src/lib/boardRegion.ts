import { Chess } from "chess.js";
import { formatUci } from "@/lib/chessMoves";

export type TeachingBoardSize = 4 | 6 | 8;

export type BoardViewport = {
  files: number;
  ranks: number;
};

export function resolveBoardViewport(
  boardSize: TeachingBoardSize | 8 = 8,
  boardFiles?: number,
  boardRanks?: number,
): BoardViewport {
  if (boardFiles != null && boardRanks != null) {
    return { files: boardFiles, ranks: boardRanks };
  }
  return { files: boardSize, ranks: boardSize };
}

/** CSS vars so rectangular mini boards keep square cells while fitting the viewport. */
export function boardAspectCssVars(viewport: BoardViewport): Record<string, string> {
  return {
    "--abc-board-aspect": `${viewport.files} / ${viewport.ranks}`,
    "--abc-board-files": String(viewport.files),
    "--abc-board-ranks": String(viewport.ranks),
  };
}

/** Square lies on a cropped teaching / mini board. */
export function inBoardRegion(
  sq: string,
  viewport: BoardViewport | TeachingBoardSize | number,
): boolean {
  if (typeof viewport === "number") {
    if (viewport >= 8) return true;
    const file = sq.charCodeAt(0) - 97;
    const rank = Number(sq[1]);
    return file >= 0 && file < viewport && rank >= 1 && rank <= viewport;
  }
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]);
  return file >= 0 && file < viewport.files && rank >= 1 && rank <= viewport.ranks;
}

export function uciInBoardRegion(
  uci: string,
  viewport: BoardViewport | TeachingBoardSize,
): boolean {
  if (uci.length < 4) return false;
  return inBoardRegion(uci.slice(0, 2), viewport) && inBoardRegion(uci.slice(2, 4), viewport);
}

/** Prefer defender replies that stay on the visible board. */
export function pickDefenderUci(
  fen: string,
  viewport: BoardViewport | TeachingBoardSize,
): string | null {
  const chess = new Chess(fen);
  const verbose = chess.moves({ verbose: true });
  const inBox = verbose.filter(
    (m) => inBoardRegion(m.from, viewport) && inBoardRegion(m.to, viewport),
  );
  if (!inBox.length) return null;
  const move = inBox[Math.floor(Math.random() * inBox.length)];
  return formatUci(move);
}
