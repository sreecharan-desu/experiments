import packed from "./mateInTwoData.json" with { type: "json" };
import type { MatePuzzle } from "./playLine";

type Packed = [event: string, fen: string, solution: string[]];

const ROWS = packed as Packed[];

export const MATE_TWO: MatePuzzle[] = ROWS.map(([, fen, solution], index) => ({
  id: `m2-${index + 1}`,
  fen,
  solution,
}));

export const MATE_TWO_COUNT = MATE_TWO.length;
