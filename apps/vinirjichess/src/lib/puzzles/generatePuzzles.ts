/**
 * Builds a fresh puzzle batch at request time so rush / storm / jet
 * are not the same 16 starter positions every run.
 */

import { randomUUID } from "crypto";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { ratingBandFor, type Puzzle } from "@/server/types/Puzzle";
import { alreadyGivingCheck } from "./playable";
import { STARTER_PUZZLES } from "./starterPuzzles";

type Color = "w" | "b";
type Piece = { type: PieceSymbol; color: Color; sq: string };

const VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function sq(file: number, rank: number) {
  return `${String.fromCharCode(97 + file)}${rank}`;
}

function fileOf(square: string) {
  return square.charCodeAt(0) - 97;
}

function rankOf(square: string) {
  return Number(square[1]);
}

function allSquares() {
  const out: string[] = [];
  for (let file = 0; file < 8; file += 1) {
    for (let rank = 1; rank <= 8; rank += 1) out.push(sq(file, rank));
  }
  return out;
}

const SQUARES = allSquares();

function knightFrom(square: string) {
  const file = fileOf(square);
  const rank = rankOf(square);
  const out: string[] = [];
  for (const [df, dr] of [
    [1, 2],
    [1, -2],
    [-1, 2],
    [-1, -2],
    [2, 1],
    [2, -1],
    [-2, 1],
    [-2, -1],
  ]) {
    const nextFile = file + df;
    const nextRank = rank + dr;
    if (nextFile >= 0 && nextFile <= 7 && nextRank >= 1 && nextRank <= 8) {
      out.push(sq(nextFile, nextRank));
    }
  }
  return out;
}

function ray(from: string, df: number, dr: number) {
  const out: string[] = [];
  let file = fileOf(from) + df;
  let rank = rankOf(from) + dr;
  while (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) {
    out.push(sq(file, rank));
    file += df;
    rank += dr;
  }
  return out;
}

function fenFrom(pieces: Piece[], extras?: { turn?: Color; ep?: string }) {
  const game = new Chess();
  game.clear();
  for (const piece of pieces) {
    if (!game.put({ type: piece.type, color: piece.color }, piece.sq as Square)) {
      return null;
    }
  }
  const parts = game.fen().split(" ");
  if (extras?.turn) parts[1] = extras.turn;
  if (extras?.ep) parts[3] = extras.ep;
  try {
    new Chess(parts.join(" "));
  } catch {
    return null;
  }
  return parts.join(" ");
}

function material(chess: Chess, color: Color) {
  return chess
    .board()
    .flat()
    .filter((cell) => cell && cell.color === color)
    .reduce((sum, cell) => sum + VALUES[cell!.type], 0);
}

function lineIsWinning(fen: string, solution: string[]) {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return false;
  }
  const solver = chess.turn();
  if (chess.isCheckmate() || chess.isStalemate() || alreadyGivingCheck(chess)) {
    return false;
  }
  const before =
    material(chess, solver) - material(chess, solver === "w" ? "b" : "w");

  for (let i = 0; i < solution.length; i += 1) {
    const uci = solution[i];
    const expected = i % 2 === 0 ? solver : solver === "w" ? "b" : "w";
    if (chess.turn() !== expected) return false;
    let move;
    try {
      move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || "q",
      });
    } catch {
      move = null;
    }
    if (!move) return false;
  }

  if (solution.length % 2 === 0 && solution.length !== 2) return false;
  const mate = chess.isCheckmate();
  const after =
    material(chess, solver) - material(chess, solver === "w" ? "b" : "w");
  return mate || after - before > 0;
}

function makePuzzle(
  fen: string,
  solution: string[],
  rating: number,
  themes: string[],
): Puzzle | null {
  if (!lineIsWinning(fen, solution)) return null;
  return {
    puzzleId: `gen-${randomUUID()}`,
    fen,
    solution,
    rating,
    themes,
    ratingBand: ratingBandFor(rating),
    source: "generated",
  };
}

function jitterRating(base: number, around: number) {
  const pulled = Math.round(base * 0.55 + around * 0.45);
  const jitter = Math.floor(Math.random() * 90) - 45;
  return Math.max(450, Math.min(2100, pulled + jitter));
}

function genBackRank(around: number): Puzzle | null {
  const kingside = Math.random() < 0.5;
  const rookFile = pick((kingside ? "abcdef" : "cdefgh").split(""));
  const kingFile = pick("abcdefgh".split("").filter((file) => file !== rookFile));
  const fen = kingside
    ? fenFrom([
        { type: "k", color: "b", sq: "g8" },
        { type: "p", color: "b", sq: "f7" },
        { type: "p", color: "b", sq: "g7" },
        { type: "p", color: "b", sq: "h7" },
        { type: "r", color: "w", sq: `${rookFile}1` },
        { type: "k", color: "w", sq: `${kingFile}1` },
      ])
    : fenFrom([
        { type: "k", color: "b", sq: "b8" },
        { type: "p", color: "b", sq: "a7" },
        { type: "p", color: "b", sq: "b7" },
        { type: "p", color: "b", sq: "c7" },
        { type: "r", color: "w", sq: `${rookFile}1` },
        { type: "k", color: "w", sq: `${kingFile}1` },
      ]);
  if (!fen) return null;
  return makePuzzle(
    fen,
    [`${rookFile}1${rookFile}8`],
    jitterRating(620, around),
    ["backRankMate", "mateIn1"],
  );
}

function genCorridorMate(around: number): Puzzle | null {
  const rookFile = pick("abcdef".split(""));
  const fen = fenFrom([
    { type: "k", color: "b", sq: "h8" },
    { type: "k", color: "w", sq: pick(["f6", "g6", "f7"]) },
    { type: "r", color: "w", sq: `${rookFile}1` },
  ]);
  if (!fen) return null;
  return makePuzzle(
    fen,
    [`${rookFile}1${rookFile}8`],
    jitterRating(700, around),
    ["mateIn1", "rookEndgame"],
  );
}

function genQueenMate(around: number): Puzzle | null {
  const patterns: { pieces: Piece[]; from: string; to: string }[] = [
    {
      pieces: [
        { type: "k", color: "b", sq: "h8" },
        { type: "k", color: "w", sq: "g6" },
        { type: "q", color: "w", sq: "a1" },
      ],
      from: "a1",
      to: "a8",
    },
    {
      pieces: [
        { type: "k", color: "b", sq: "a8" },
        { type: "k", color: "w", sq: "b6" },
        { type: "q", color: "w", sq: "h1" },
      ],
      from: "h1",
      to: "h8",
    },
    {
      pieces: [
        { type: "k", color: "b", sq: "h8" },
        { type: "p", color: "b", sq: "g7" },
        { type: "p", color: "b", sq: "h7" },
        { type: "k", color: "w", sq: "g1" },
        { type: "q", color: "w", sq: "b1" },
      ],
      from: "b1",
      to: "b8",
    },
    {
      pieces: [
        { type: "k", color: "b", sq: "a8" },
        { type: "p", color: "b", sq: "a7" },
        { type: "p", color: "b", sq: "b7" },
        { type: "k", color: "w", sq: "b1" },
        { type: "q", color: "w", sq: "g1" },
      ],
      from: "g1",
      to: "g8",
    },
  ];
  const pattern = pick(patterns);
  const fen = fenFrom(pattern.pieces);
  if (!fen) return null;
  return makePuzzle(
    fen,
    [`${pattern.from}${pattern.to}`],
    jitterRating(680, around),
    ["mateIn1", "queenEndgame"],
  );
}

function genKnightFork(around: number): Puzzle | null {
  const fork = pick(SQUARES.filter((square) => knightFrom(square).length >= 4));
  const attacks = shuffle(knightFrom(fork));
  const kingSq = attacks[0];
  const pieceSq = attacks[1];
  const pieceType = pick(["r", "q", "b"] as const);
  const from = pick(
    knightFrom(fork).filter((square) => square !== kingSq && square !== pieceSq),
  );
  if (!from) return null;

  const used = new Set([fork, kingSq, pieceSq, from]);
  const whiteKing = pick(SQUARES.filter((square) => !used.has(square)));
  const fen = fenFrom([
    { type: "n", color: "w", sq: from },
    { type: "k", color: "w", sq: whiteKing },
    { type: "k", color: "b", sq: kingSq },
    { type: pieceType, color: "b", sq: pieceSq },
  ]);
  if (!fen) return null;

  const play = new Chess(fen);
  let first;
  try {
    first = play.move({ from, to: fork });
  } catch {
    first = null;
  }
  if (!first) return null;
  if (play.isCheckmate()) {
    return makePuzzle(fen, [`${from}${fork}`], jitterRating(1000, around), [
      "fork",
      "mateIn1",
    ]);
  }
  if (!play.inCheck()) return null;

  const replies = play.moves({ verbose: true });
  const reply =
    replies.find((move) => move.piece === "k") ??
    replies.find((move) => move.to !== pieceSq) ??
    replies[0];
  if (!reply) return null;
  play.move(reply);
  let take;
  try {
    take = play.move({ from: fork, to: pieceSq });
  } catch {
    take = null;
  }
  if (!take?.captured) {
    return makePuzzle(fen, [`${from}${fork}`], jitterRating(860, around), [
      "fork",
      "knightFork",
    ]);
  }
  return makePuzzle(
    fen,
    [`${from}${fork}`, `${reply.from}${reply.to}`, `${fork}${pieceSq}`],
    jitterRating(900, around),
    ["fork", "knightFork"],
  );
}

function attacksOf(type: PieceSymbol, from: string, occupied: Set<string>) {
  if (type === "n") return knightFrom(from);
  if (type === "k") {
    const out: string[] = [];
    for (let df = -1; df <= 1; df += 1) {
      for (let dr = -1; dr <= 1; dr += 1) {
        if (df === 0 && dr === 0) continue;
        const file = fileOf(from) + df;
        const rank = rankOf(from) + dr;
        if (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) out.push(sq(file, rank));
      }
    }
    return out;
  }
  const dirs =
    type === "b"
      ? [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]
      : type === "r"
        ? [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]
        : [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
  const out: string[] = [];
  for (const [df, dr] of dirs) {
    for (const square of ray(from, df, dr)) {
      out.push(square);
      if (occupied.has(square)) break;
    }
  }
  return out;
}

function genHanging(around: number): Puzzle | null {
  const victimType = pick(["q", "r", "b", "n"] as const);
  const attackerType = pick(["q", "r", "b", "n"] as const);
  const target = pick(SQUARES);
  const occupied = new Set([target]);
  const origins = SQUARES.filter((from) => {
    if (from === target) return false;
    return attacksOf(attackerType, from, occupied).includes(target);
  });
  if (!origins.length) return null;
  const from = pick(origins);
  const used = new Set([target, from]);
  const blackKing = pick(SQUARES.filter((square) => !used.has(square)));
  used.add(blackKing);
  const whiteKing = pick(SQUARES.filter((square) => !used.has(square)));
  const fen = fenFrom([
    { type: attackerType, color: "w", sq: from },
    { type: "k", color: "w", sq: whiteKing },
    { type: victimType, color: "b", sq: target },
    { type: "k", color: "b", sq: blackKing },
  ]);
  if (!fen) return null;
  return makePuzzle(
    fen,
    [`${from}${target}`],
    jitterRating(740, around),
    ["hangingPiece", attackerType === "r" ? "rook" : attackerType === "b" ? "bishop" : "exchange"],
  );
}

function genSkewer(around: number): Puzzle | null {
  const diagonal = Math.random() < 0.5;
  const dirs = diagonal
    ? [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]
    : [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
  const attackerType = diagonal ? pick(["b", "q"] as const) : pick(["r", "q"] as const);
  const from = pick(SQUARES);
  const [df, dr] = pick(dirs);
  const line = ray(from, df, dr);
  if (line.length < 3) return null;
  const kingIndex = pick([0, 1]);
  const pieceIndex = pick([kingIndex + 1, kingIndex + 2].filter((i) => i < line.length));
  if (pieceIndex === undefined) return null;
  const kingSq = line[kingIndex];
  const pieceSq = line[pieceIndex];
  const victim = pick(["q", "r"] as const);
  const used = new Set([from, kingSq, pieceSq]);
  const whiteKing = pick(SQUARES.filter((square) => !used.has(square)));
  const fen = fenFrom([
    { type: attackerType, color: "w", sq: from },
    { type: "k", color: "w", sq: whiteKing },
    { type: "k", color: "b", sq: kingSq },
    { type: victim, color: "b", sq: pieceSq },
  ]);
  if (!fen) return null;

  const play = new Chess(fen);
  let first;
  try {
    first = play.move({ from, to: kingSq });
  } catch {
    first = null;
  }
  if (!first || !play.inCheck()) return null;
  if (play.isCheckmate()) {
    return makePuzzle(fen, [`${from}${kingSq}`], jitterRating(1100, around), [
      "skewer",
      "mateIn1",
    ]);
  }
  const replies = play.moves({ verbose: true }).filter((move) => move.piece === "k");
  const reply = replies.find((move) => move.to !== pieceSq) ?? replies[0];
  if (!reply) return null;
  play.move(reply);
  let take;
  try {
    take = play.move({ from: kingSq, to: pieceSq });
  } catch {
    take = null;
  }
  if (!take?.captured) return null;
  return makePuzzle(
    fen,
    [`${from}${kingSq}`, `${reply.from}${reply.to}`, `${kingSq}${pieceSq}`],
    jitterRating(1150, around),
    ["skewer", attackerType === "b" ? "bishop" : "rook"],
  );
}

function mapSquare(square: string, mirror: boolean, flipRanks: boolean) {
  let file = fileOf(square);
  let rank = rankOf(square);
  if (mirror) file = 7 - file;
  if (flipRanks) rank = 9 - rank;
  return sq(file, rank);
}

function genFromStarter(around: number): Puzzle | null {
  const base = pick(STARTER_PUZZLES);
  const mirror = Math.random() < 0.5;
  const flipRanks = Math.random() < 0.4;
  const game = new Chess(base.fen);
  const pieces: Piece[] = [];
  for (const row of game.board()) {
    for (const cell of row) {
      if (!cell) continue;
      pieces.push({
        type: cell.type,
        color: cell.color,
        sq: mapSquare(cell.square, mirror, flipRanks),
      });
    }
  }
  const parts = base.fen.split(" ");
  const fen = fenFrom(pieces, { turn: parts[1] as Color });
  if (!fen) return null;
  const solution = base.solution.map((uci) => {
    const from = mapSquare(uci.slice(0, 2), mirror, flipRanks);
    const to = mapSquare(uci.slice(2, 4), mirror, flipRanks);
    return `${from}${to}${uci.slice(4)}`;
  });
  return makePuzzle(
    fen,
    solution,
    jitterRating(base.rating, around),
    base.themes,
  );
}

type Generator = (around: number) => Puzzle | null;

function generatorsFor(around: number): Generator[] {
  const easy: Generator[] = [genBackRank, genCorridorMate, genQueenMate, genHanging, genFromStarter];
  const mid: Generator[] = [genKnightFork, genHanging, genBackRank, genFromStarter, genQueenMate];
  const hard: Generator[] = [genKnightFork, genSkewer, genHanging, genFromStarter, genCorridorMate];
  if (around < 800) return easy;
  if (around < 1200) return [...mid, ...easy];
  return [...hard, ...mid];
}

export function generatePuzzleBatch(count: number, aroundRating: number): Puzzle[] {
  const out: Puzzle[] = [];
  const seen = new Set<string>();
  const gens = generatorsFor(aroundRating);
  let attempts = 0;
  const limit = Math.max(count * 50, 200);

  while (out.length < count && attempts < limit) {
    attempts += 1;
    let puzzle: Puzzle | null = null;
    try {
      puzzle = pick(gens)(aroundRating);
    } catch {
      continue;
    }
    if (!puzzle || seen.has(puzzle.fen)) continue;
    seen.add(puzzle.fen);
    out.push(puzzle);
  }

  return out;
}
