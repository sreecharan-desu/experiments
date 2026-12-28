import type { BoardViewport } from "@/lib/boardRegion";

export type PlayLevelId = "pawn-race" | "mini-4x8" | "mini-5x8" | "full";

export type MiniWinRule = "pawn-race" | "capture-all" | "checkmate";

export type PawnRaceLanes = 3 | 4 | 6 | 8;

export const PAWN_RACE_LANES: PawnRaceLanes[] = [3, 4, 6, 8];

export function pawnRaceOpponentLevel(lanes: PawnRaceLanes): number {
  switch (lanes) {
    case 3:
      return 1;
    case 4:
      return 2;
    case 6:
      return 3;
    case 8:
      return 4;
  }
}

/**
 * Pawn-only “race the pawns” position.
 *
 * `lanes` controls how many **files from the left edge** (a..)
 * contain pawns.
 *
 * Kings stay on h1/h8; the UI hides them in pawn-only mode.
 */
export function pawnRaceStartFen(lanes: PawnRaceLanes): string {
  const empties = 8 - lanes;
  const tail = empties > 0 ? String(empties) : "";

  const whitePawns = "P".repeat(lanes) + tail;
  const blackPawns = "p".repeat(lanes) + tail;

  // 8 → 1 ranks: h8 king, pawns on rank 7, empty ranks 6-3,
  // pawns on rank 2, h1 king. White to move first.
  return `7k/${blackPawns}/8/8/8/8/${whitePawns}/7K w - - 0 1`;
}

export type PlayLevel = {
  id: PlayLevelId;
  level: number;
  title: string;
  tagline: string;
  description: string;
  objective: string;
  href: string;
  /** Mini-game routes only — full chess uses the computer page. */
  mini?: {
    startFen: string;
    viewport: BoardViewport;
    winRule: MiniWinRule;
    /** Pieces listed for the UI blurb. */
    pieces: string;
  };
};

export const PLAY_LEVELS: PlayLevel[] = [
  {
    id: "pawn-race",
    level: 1,
    title: "Pawn race",
    tagline: "Reach the last rank first.",
    description: "Be the first pawn to reach the other side!",
    objective: "Promote a pawn before your opponent.",
    href: "/play/pawn-race",
    mini: {
      startFen: pawnRaceStartFen(3),
      viewport: { files: 3, ranks: 8 },
      winRule: "pawn-race",
      pieces: "3 pawns vs 3 pawns",
    },
  },
  {
    id: "mini-4x8",
    level: 2,
    title: "4×8 capture chess",
    tagline: "Capture every enemy piece.",
    description: "A smaller board on files a–d. No checkmate — take everything!",
    objective: "Capture all opponent pieces.",
    href: "/play/mini-4x8",
    mini: {
      startFen: "rnbq2k1/pppp4/8/8/8/8/PPPP4/RNBQ2K1 w - - 0 1",
      viewport: { files: 4, ranks: 8 },
      winRule: "capture-all",
      pieces: "Queen, rook, bishop, knight, pawns",
    },
  },
  {
    id: "mini-5x8",
    level: 3,
    title: "5×8 checkmate chess",
    tagline: "Checkmate on a narrow board.",
    description: "Files a–e with kings. Learn how every piece moves, then deliver mate.",
    objective: "Checkmate the opponent's king.",
    href: "/play/mini-5x8",
    mini: {
      startFen: "rnbqk3/ppppp3/8/8/8/8/PPPPP3/RNBQK3 w - - 0 1",
      viewport: { files: 5, ranks: 8 },
      winRule: "checkmate",
      pieces: "King, queen, rook, bishop, knight, pawns",
    },
  },
  {
    id: "full",
    level: 4,
    title: "Full chess",
    tagline: "The complete game.",
    description: "Play a rated game against a named computer opponent on the full board.",
    objective: "Checkmate your opponent.",
    href: "/play/computer?level=4",
  },
];

export function playLevel(id: PlayLevelId) {
  return PLAY_LEVELS.find((level) => level.id === id);
}

export const MINI_LEVELS = PLAY_LEVELS.filter((level) => level.mini);
