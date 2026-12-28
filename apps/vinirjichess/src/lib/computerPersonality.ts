/**
 * How each named computer opponent plays.
 *
 * Levels 1–6 get gradually stronger: fewer gifted pieces, a better opening,
 * then fewer blunders. Custom (non-starting) positions always use a strong engine.
 */

import { Chess, type Move } from "chess.js";
import { formatUci } from "@/lib/chessMoves";
import { START_FEN } from "@/lib/setupPosition";
import {
  isComputerLevel,
  type ComputerLevel,
} from "@/lib/computerOpponents";

export type MoveIntent = "beginner" | "quiet" | "blunder" | "medium" | "best";

export type ComputerPlan = {
  intent: MoveIntent;
  depth: number;
  /** Bound the WASM search so the opponent always moves. */
  movetimeMs: number;
  /** Extra cap so a 500ms search cannot run out to full strength. */
  nodes: number;
  thinkMin: number;
  thinkMax: number;
};

type Personality = {
  /** Play the opening this well through this full-move number (inclusive). */
  openingMoves: number;
  openingDepth: number;
  restDepth: number;
  restNodes: number;
  blunderBudget: number;
  beginner: boolean;
  blunderChance: number;
  /**
   * After the opening, skip Stockfish this often. Even depth-1 WASM play is
   * far above the academy ratings (100–650), so low levels must mostly move
   * from the legal-move pool.
   */
  skipEngineChance: number;
  thinkMin: number;
  thinkMax: number;
};

const PIECE_VALUE: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const CUSTOM_POSITION_ENGINE: ComputerPlan = {
  intent: "best",
  depth: 12,
  movetimeMs: 2200,
  nodes: 24_000,
  thinkMin: 350,
  thinkMax: 850,
};

const PERSONALITY: Record<ComputerLevel, Personality> = {
  // ~100: hang pieces so kids can take free material. No engine.
  1: {
    openingMoves: 0,
    openingDepth: 1,
    restDepth: 1,
    restNodes: 40,
    blunderBudget: 99,
    beginner: true,
    blunderChance: 1,
    skipEngineChance: 1,
    thinkMin: 220,
    thinkMax: 480,
  },
  // ~250: quiet random chess, rare 1-ply peek.
  2: {
    openingMoves: 0,
    openingDepth: 1,
    restDepth: 1,
    restNodes: 80,
    blunderBudget: 14,
    beginner: false,
    blunderChance: 0.4,
    skipEngineChance: 0.88,
    thinkMin: 280,
    thinkMax: 560,
  },
  // ~400: still mostly local, occasional shallow search.
  3: {
    openingMoves: 0,
    openingDepth: 2,
    restDepth: 2,
    restNodes: 280,
    blunderBudget: 10,
    beginner: false,
    blunderChance: 0.32,
    skipEngineChance: 0.62,
    thinkMin: 320,
    thinkMax: 650,
  },
  // ~650: a short, shallow opening, then mixed play.
  4: {
    openingMoves: 6,
    openingDepth: 3,
    restDepth: 4,
    restNodes: 1_200,
    blunderBudget: 6,
    beginner: false,
    blunderChance: 0.26,
    skipEngineChance: 0.28,
    thinkMin: 360,
    thinkMax: 720,
  },
  // ~1000: engine most of the time, still a few gifts.
  5: {
    openingMoves: 12,
    openingDepth: 6,
    restDepth: 7,
    restNodes: 6_000,
    blunderBudget: 3,
    beginner: false,
    blunderChance: 0.16,
    skipEngineChance: 0.08,
    thinkMin: 400,
    thinkMax: 800,
  },
  // ~1400: strongest student seat. Rare blunder, full capped search.
  6: {
    openingMoves: 20,
    openingDepth: 10,
    restDepth: 12,
    restNodes: 16_000,
    blunderBudget: 1,
    beginner: false,
    blunderChance: 0.08,
    skipEngineChance: 0,
    thinkMin: 450,
    thinkMax: 900,
  },
};

export function fenSignature(fen: string) {
  const parts = fen.trim().split(/\s+/);
  return `${parts[0] || ""} ${parts[1] === "b" ? "b" : "w"} ${parts[2] || "-"} ${parts[3] || "-"}`;
}

export function isCustomStartFen(fen?: string | null) {
  if (!fen?.trim()) return false;
  return fenSignature(fen) !== fenSignature(START_FEN);
}

export function fullMoveFromFen(fen: string) {
  const n = Number(fen.trim().split(/\s+/)[5]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

/** Browser WASM Stockfish 10 stalls on unbounded high depth. Keep searches short. */
function thinkMsForDepth(depth: number) {
  if (depth <= 4) return 500;
  if (depth <= 6) return 800;
  if (depth <= 8) return 1200;
  if (depth <= 10) return 1600;
  return 2200;
}

export function planComputerMove(opts: {
  level: number;
  fullMove: number;
  blundersUsed: number;
  strong?: boolean;
  rng?: () => number;
}): ComputerPlan {
  if (opts.strong) return CUSTOM_POSITION_ENGINE;
  const level: ComputerLevel = isComputerLevel(opts.level) ? opts.level : 1;
  const p = PERSONALITY[level];
  if (p.beginner) {
    return {
      intent: "beginner",
      depth: 1,
      movetimeMs: 0,
      nodes: 0,
      thinkMin: p.thinkMin,
      thinkMax: p.thinkMax,
    };
  }
  if (opts.fullMove <= p.openingMoves) {
    return {
      intent: "best",
      depth: p.openingDepth,
      movetimeMs: thinkMsForDepth(p.openingDepth),
      nodes: p.restNodes,
      thinkMin: p.thinkMin,
      thinkMax: p.thinkMax,
    };
  }
  const rng = opts.rng ?? Math.random;
  if (opts.blundersUsed < p.blunderBudget && rng() < p.blunderChance) {
    return {
      intent: "blunder",
      depth: 1,
      movetimeMs: 0,
      nodes: 0,
      thinkMin: p.thinkMin,
      thinkMax: p.thinkMax,
    };
  }
  if (rng() < p.skipEngineChance) {
    return {
      intent: "quiet",
      depth: 1,
      movetimeMs: 0,
      nodes: 0,
      thinkMin: p.thinkMin,
      thinkMax: p.thinkMax,
    };
  }
  return {
    intent: "medium",
    depth: p.restDepth,
    movetimeMs: thinkMsForDepth(p.restDepth),
    nodes: p.restNodes,
    thinkMin: p.thinkMin,
    thinkMax: p.thinkMax,
  };
}

function toUci(move: Move) {
  return formatUci(move);
}

function giftAfter(board: Chess, move: Move) {
  board.move(move);
  const replies = board.moves({ verbose: true }) as Move[];
  board.undo();
  let gift = 0;
  for (const reply of replies) {
    if (!reply.captured) continue;
    gift = Math.max(gift, PIECE_VALUE[reply.captured] ?? 0);
  }
  return gift;
}

/** Quiet or soft-capture legal move — weaker than even a 1-ply engine peek. */
export function pickQuietMove(fen: string, rng: () => number = Math.random): string | null {
  try {
    const board = new Chess(fen);
    const legal = board.moves({ verbose: true }) as Move[];
    if (!legal.length) return null;
    const quiet = legal.filter((move) => !move.captured && !move.promotion);
    const soft = legal.filter(
      (move) => move.captured && (PIECE_VALUE[move.captured] ?? 0) <= 3 && !move.promotion,
    );
    const noQueen = legal.filter((move) => move.captured !== "q");
    const pool = quiet.length ? quiet : soft.length ? soft : noQueen.length ? noQueen : legal;
    return toUci(pool[Math.floor(rng() * pool.length)]!);
  } catch {
    return null;
  }
}

/** Hang pieces / miss recaptures so a beginner can take free material. */
export function pickBeginnerMove(fen: string, rng: () => number = Math.random): string | null {
  try {
    const board = new Chess(fen);
    const legal = board.moves({ verbose: true }) as Move[];
    if (!legal.length) return null;

    let bestGift = -1;
    const gifts: Move[] = [];
    for (const move of legal) {
      const gift = giftAfter(board, move);
      if (gift > bestGift) {
        bestGift = gift;
        gifts.length = 0;
        gifts.push(move);
      } else if (gift === bestGift) {
        gifts.push(move);
      }
    }

    if (bestGift >= 3 && gifts.length) {
      const quiet = gifts.filter((move) => !move.captured);
      const pool = quiet.length ? quiet : gifts;
      return toUci(pool[Math.floor(rng() * pool.length)]!);
    }

    const quiet = legal.filter((move) => !move.captured && !move.promotion);
    const soft = legal.filter((move) => move.captured && (PIECE_VALUE[move.captured] ?? 0) <= 3);
    const pool = quiet.length ? quiet : soft.length ? soft : legal;
    return toUci(pool[Math.floor(rng() * pool.length)]!);
  } catch {
    return null;
  }
}

export function pickBlunderMove(
  fen: string,
  bestUci?: string | null,
  rng: () => number = Math.random,
) {
  const move = pickBeginnerMove(fen, rng);
  if (move && move !== bestUci) return move;
  try {
    const board = new Chess(fen);
    const legal = board.moves({ verbose: true }) as Move[];
    const others = legal.filter((m) => toUci(m) !== bestUci);
    const pool = others.length ? others : legal;
    if (!pool.length) return move;
    return toUci(pool[Math.floor(rng() * pool.length)]!);
  } catch {
    return move;
  }
}

/** Any legal move when the engine fails to answer — never hang the game. */
export function pickAnyLegalMove(fen: string): string | null {
  try {
    const board = new Chess(fen);
    const legal = board.moves({ verbose: true }) as Move[];
    if (!legal.length) return null;
    return toUci(legal[0]!);
  } catch {
    return null;
  }
}
