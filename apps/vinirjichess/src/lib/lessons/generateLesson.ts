/**
 * Builds a fresh copy of a curriculum lesson with new positions.
 *
 * Lesson ids, titles and step kinds stay the same so progress tracking is
 * unchanged. FENs, answers and square mentions are generated per visit.
 */

import { Chess, type PieceSymbol, type Square } from "chess.js";
import { fetchLichessPuzzles } from "@/lib/puzzles/lichess";
import type { Puzzle } from "@/server/types/Puzzle";
import type { BoardSize, Lesson, LessonStep } from "./curriculum";
import { goalStepIsWinnable } from "./goalSolvable";

/** Lichess theme used as a live practice step on full-board lessons. */
const LICHESS_THEME: Record<string, string> = {
  castling: "castling",
  promotion: "promotion",
  "en-passant": "enPassant",
  "back-rank": "backRankMate",
  "queen-mate-8": "mateIn1",
  fork: "fork",
  pin: "pin",
};

type Color = "w" | "b";
type Piece = { type: PieceSymbol; color: Color; sq: string };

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

function inBox(square: string, size: BoardSize) {
  return fileOf(square) >= 0 && fileOf(square) < size && rankOf(square) >= 1 && rankOf(square) <= size;
}

function boxSquares(size: BoardSize) {
  const out: string[] = [];
  for (let file = 0; file < size; file += 1) {
    for (let rank = 1; rank <= size; rank += 1) out.push(sq(file, rank));
  }
  return out;
}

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

function fenFrom(pieces: Piece[], extras?: { turn?: Color; ep?: string; castling?: string }) {
  const game = new Chess();
  game.clear();
  for (const piece of pieces) {
    if (!game.put({ type: piece.type, color: piece.color }, piece.sq as Square)) {
      throw new Error(`Cannot place ${piece.color}${piece.type} on ${piece.sq}`);
    }
  }
  const parts = game.fen().split(" ");
  if (extras?.turn) parts[1] = extras.turn;
  if (extras?.castling !== undefined) parts[2] = extras.castling;
  if (extras?.ep !== undefined) parts[3] = extras.ep;
  const fen = parts.join(" ");
  new Chess(fen);
  return fen;
}

function dests(fen: string, from: string, size: BoardSize) {
  const game = new Chess(fen);
  return game
    .moves({ square: from as Square, verbose: true })
    .map((move) => move.to)
    .filter((square) => inBox(square, size));
}

function answersFor(fen: string, from: string, to: string, promotion?: string) {
  const game = new Chess(fen);
  const move = game.move({ from, to, promotion });
  if (!move) throw new Error(`Illegal lesson move ${from}${to}`);
  const uci = `${from}${to}${promotion ?? ""}`;
  return [...new Set([move.san, uci, `${from}${to}`])];
}

function kingCornerPair(size: BoardSize) {
  if (size === 8) return { w: "e1", b: "e8" };
  // Visible corners on the teaching grid (not h-file off the cropped view).
  return { w: sq(size - 1, 1), b: sq(size - 1, size) };
}

function offboardKings(size: BoardSize): Piece[] {
  const { w, b } = kingCornerPair(size);
  return [
    { type: "k", color: "w", sq: w },
    { type: "k", color: "b", sq: b },
  ];
}

function mapSquare(
  square: string,
  opts: { mirror: boolean; flipRanks: boolean; df?: number; dr?: number },
) {
  let file = fileOf(square);
  let rank = rankOf(square);
  if (opts.mirror) file = 7 - file;
  if (opts.flipRanks) rank = 9 - rank;
  file += opts.df ?? 0;
  rank += opts.dr ?? 0;
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return sq(file, rank);
}

function transformFen(
  fen: string,
  opts: { mirror: boolean; flipRanks: boolean; df?: number; dr?: number },
) {
  const game = new Chess(fen);
  const pieces: Piece[] = [];
  for (const row of game.board()) {
    for (const cell of row) {
      if (!cell) continue;
      const next = mapSquare(cell.square, opts);
      if (!next) return null;
      pieces.push({ type: cell.type, color: cell.color, sq: next });
    }
  }
  const parts = fen.split(" ");
  let ep = parts[3];
  if (ep !== "-") {
    const nextEp = mapSquare(ep, opts);
    if (!nextEp) return null;
    ep = nextEp;
  }
  return fenFrom(pieces, { turn: parts[1] as Color, ep, castling: "-" });
}

function rewriteSquares(text: string, map: (square: string) => string | null) {
  return text.replace(/\b[a-h][1-8]\b/g, (square) => map(square) ?? square);
}

function rookLesson(): LessonStep[] {
  const size = 4;
  const file = pick([0, 1, 2, 3]);
  const fromRank = pick([1, 2, 3]);
  const from = sq(file, fromRank);
  const top = sq(file, 4);
  const pieces: Piece[] = [{ type: "r", color: "w", sq: from }, ...offboardKings(size)];
  const fen = fenFrom(pieces);
  const pawnAt = top;
  const captureFen = fenFrom([...pieces, { type: "p", color: "b", sq: pawnAt }]);

  const sideFile = pick([0, 1, 2, 3].filter((value) => value !== file));
  const extraRank = pick([1, 2, 3, 4].filter((value) => value !== fromRank));
  const goalPawns = [...new Set([top, sq(sideFile, fromRank), sq(sideFile, extraRank)])].filter(
    (square) => square !== from,
  );
  const goalFen = fenFrom([
    ...pieces,
    ...goalPawns.map((square) => ({ type: "p" as const, color: "b" as const, sq: square })),
  ]);

  return [
    {
      kind: "explain",
      text: "The rook moves in straight lines: up, down, left or right. It can travel as far as it likes, but it cannot jump over anything.",
      fen,
      highlights: dests(fen, from, size),
    },
    {
      kind: "move",
      text: `Move the rook to the top of the board (${top}).`,
      fen,
      answers: answersFor(fen, from, top),
      hint: `Slide it straight up the ${from[0]}-file.`,
    },
    {
      kind: "move",
      text: "Now capture the black pawn.",
      fen: captureFen,
      answers: answersFor(captureFen, from, pawnAt),
      hint: "The rook can slide up and take it.",
    },
    {
      kind: "goal",
      text: "Capture every black pawn. Take your time — there is no clock.",
      fen: goalFen,
      goal: "capture-all",
      hint: "Line up on a file or rank, then slide in.",
    },
  ];
}

function bishopLesson(): LessonStep[] {
  const size = 4;
  const diagonals: string[][] = [];
  const seen = new Set<string>();
  for (const start of boxSquares(size)) {
    for (const [df, dr] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const line = [start];
      let file = fileOf(start) + df;
      let rank = rankOf(start) + dr;
      while (file >= 0 && file < size && rank >= 1 && rank <= size) {
        line.push(sq(file, rank));
        file += df;
        rank += dr;
      }
      if (line.length < 2) continue;
      const key = [...line].sort().join();
      if (seen.has(key)) continue;
      seen.add(key);
      diagonals.push(line);
    }
  }

  const line = pick(diagonals.filter((diag) => diag.length >= 3));
  const from = line[0];
  const to = line[line.length - 1];
  const pieces: Piece[] = [{ type: "b", color: "w", sq: from }, ...offboardKings(size)];
  const fen = fenFrom(pieces);
  const mid = line[Math.floor(line.length / 2)];
  const far = to;
  const goalFen = fenFrom([
    ...pieces,
    { type: "p", color: "b", sq: mid },
    { type: "p", color: "b", sq: far },
  ]);

  return [
    {
      kind: "explain",
      text: "The bishop moves diagonally. Notice it always stays on squares of the same colour — a bishop that starts on a light square can never reach a dark one.",
      fen,
      highlights: dests(fen, from, size),
    },
    {
      kind: "move",
      text: `Move the bishop diagonally to ${to}.`,
      fen,
      answers: answersFor(fen, from, to),
      hint: `Follow the diagonal all the way to ${to}.`,
    },
    {
      kind: "goal",
      text: "Capture both pawns with the bishop.",
      fen: goalFen,
      goal: "capture-all",
      hint: "Both pawns sit on the same diagonal as the bishop.",
    },
  ];
}

function queenLesson(): LessonStep[] {
  const size = 6;
  const kings = kingCornerPair(size);
  const fromOptions = ["a1", "a6", "f1", "f6", "c1", "a3"].filter(
    (sq) => sq !== kings.w && sq !== kings.b,
  );
  const from = pick(fromOptions.length ? fromOptions : ["a1", "a6", "f1", "f6", "c1", "a3"]);
  const pieces: Piece[] = [{ type: "q", color: "w", sq: from }, ...offboardKings(size)];
  const fen = fenFrom(pieces);
  const options = dests(fen, from, size).filter((square) => {
    const fileSpan = Math.abs(fileOf(square) - fileOf(from));
    const rankSpan = Math.abs(rankOf(square) - rankOf(from));
    return fileSpan + rankSpan >= 3;
  });
  const to = pick(options.length ? options : dests(fen, from, size));
  const pawnSquares = shuffle(dests(fen, from, size).filter((square) => square !== to)).slice(0, 3);
  const goalFen = fenFrom([
    ...pieces,
    ...pawnSquares.map((square) => ({ type: "p" as const, color: "b" as const, sq: square })),
  ]);

  return [
    {
      kind: "explain",
      text: "The queen moves like a rook and a bishop together: straight lines and diagonals, any distance. She is the most valuable piece, so keep her safe.",
      fen,
    },
    {
      kind: "move",
      text: `Move the queen to ${to}.`,
      fen,
      answers: answersFor(fen, from, to),
      hint: `The queen can reach ${to} in one slide.`,
    },
    {
      kind: "goal",
      text: "Capture all the black pawns with the queen.",
      fen: goalFen,
      goal: "capture-all",
      hint: "The queen can switch between straight lines and diagonals.",
    },
  ];
}

function knightLesson(): LessonStep[] {
  const size = 6;
  const starts = boxSquares(size).filter((square) => knightFrom(square).some((target) => inBox(target, size)));
  const from = pick(starts);
  const hops = knightFrom(from).filter((square) => inBox(square, size));
  const to = pick(hops);
  const pieces: Piece[] = [{ type: "n", color: "w", sq: from }, ...offboardKings(size)];
  const fen = fenFrom(pieces);

  const jumpTo = pick(hops);
  const blockers = shuffle(boxSquares(size).filter((square) => square !== from && square !== jumpTo)).slice(0, 2);
  const jumpFen = fenFrom([
    ...pieces,
    ...blockers.map((square) => ({ type: "p" as const, color: "w" as const, sq: square })),
    { type: "n", color: "b", sq: jumpTo },
  ]);

  return [
    {
      kind: "explain",
      text: "The knight moves in an L: two squares one way, then one square across. It is the only piece that can jump over others, which makes it tricky to defend against.",
      fen,
      highlights: dests(fen, from, size),
    },
    {
      kind: "move",
      text: `Move the knight to ${to}.`,
      fen,
      answers: answersFor(fen, from, to),
      hint: "Two squares one way, then one square across.",
    },
    {
      kind: "move",
      text: "Jump over the pawns and capture the black knight.",
      fen: jumpFen,
      answers: answersFor(jumpFen, from, jumpTo),
      hint: "Your knight can leap straight over other pieces.",
    },
  ];
}

function pawnLesson(): LessonStep[] {
  const size = 6;
  const file = pick([0, 1, 2, 3, 4, 5]);
  const from = sq(file, 2);
  const double = sq(file, 4);
  const pieces: Piece[] = [{ type: "p", color: "w", sq: from }, ...offboardKings(size)];
  const fen = fenFrom(pieces);

  const captureFile = pick(
    [file - 1, file + 1].filter((value) => value >= 0 && value < size),
  );
  const captureTo = sq(captureFile, 3);
  const captureFen = fenFrom([...pieces, { type: "p", color: "b", sq: captureTo }]);

  return [
    {
      kind: "explain",
      text: "Pawns move forward one square, but capture diagonally. On their first move they may go two squares. They can never move backwards.",
      fen,
    },
    {
      kind: "move",
      text: "Push the pawn two squares forward.",
      fen,
      answers: answersFor(fen, from, double),
      hint: "A pawn's first move can be a double step.",
    },
    {
      kind: "move",
      text: "Capture the black pawn. Remember: pawns take diagonally.",
      fen: captureFen,
      answers: answersFor(captureFen, from, captureTo),
      hint: "A pawn attacks the two squares diagonally in front of it.",
    },
  ];
}

function castlingLesson(): LessonStep[] {
  const kingside = Math.random() < 0.5;
  const fen = kingside
    ? pick([
        "rnbqkbnr/pppppppp/8/8/8/5NP1/PPPPPPBP/RNBQK2R w KQkq - 0 1",
        "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
        "rnbqkb1r/pppppppp/5n2/8/2B5/5N2/PPPPPPPP/RNBQK2R w KQkq - 4 3",
      ])
    : pick([
        "rnbqkbnr/pppppppp/8/8/3P4/2N1B3/PPPQPPPP/R3KBNR w KQkq - 2 3",
        "rnbqk2r/ppppppbp/5np1/8/3P4/2N1B3/PPPQPPPP/R3KBNR w KQkq - 4 5",
        "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/2N5/PPPPQPPP/R3K1NR w KQkq - 4 4",
      ]);

  const from = "e1";
  const to = kingside ? "g1" : "c1";
  return [
    {
      kind: "explain",
      text: "Castling moves your king two squares towards a rook, and the rook hops to the other side. You may only castle if neither piece has moved, the squares between them are empty, and your king is not in check.",
      fen,
    },
    {
      kind: "move",
      text: kingside ? "Castle on the kingside." : "Castle on the queenside.",
      fen,
      answers: answersFor(fen, from, to),
      hint: kingside
        ? "Move the king two squares to the right."
        : "Move the king two squares to the left.",
    },
  ];
}

function promotionLesson(): LessonStep[] {
  const file = pick([0, 1, 2, 3, 4, 5, 6, 7]);
  const from = sq(file, 7);
  const to = sq(file, 8);
  const blackKing = pick(["c8", "d8", "e8", "f8", "g8"].filter((square) => square !== to));
  const whiteKing = pick(["c1", "d1", "e1", "f1", "g1"]);
  const fen = fenFrom([
    { type: "p", color: "w", sq: from },
    { type: "k", color: "w", sq: whiteKing },
    { type: "k", color: "b", sq: blackKing },
  ]);

  return [
    {
      kind: "explain",
      text: "When a pawn reaches the far side of the board it must become a queen, rook, bishop or knight. Almost always, choose the queen.",
      fen,
    },
    {
      kind: "move",
      text: "Promote the pawn to a queen.",
      fen,
      answers: answersFor(fen, from, to, "q"),
      hint: "Push the pawn to the last rank.",
    },
  ];
}

function enPassantLesson(): LessonStep[] {
  const whiteFile = pick([1, 2, 3, 4, 5, 6]);
  const blackFile = pick([whiteFile - 1, whiteFile + 1].filter((value) => value >= 0 && value <= 7));
  const from = sq(whiteFile, 5);
  const to = sq(blackFile, 6);
  const blackPawn = sq(blackFile, 5);
  const fen = fenFrom(
    [
      { type: "p", color: "w", sq: from },
      { type: "p", color: "b", sq: blackPawn },
      { type: "k", color: "w", sq: "e1" },
      { type: "k", color: "b", sq: "e8" },
    ],
    { ep: to, turn: "w" },
  );

  return [
    {
      kind: "explain",
      text: "If a pawn makes its two-square jump and lands right beside your pawn, you may capture it as if it had only moved one square. You must do it immediately — the chance disappears after one move.",
      fen,
    },
    {
      kind: "move",
      text: `Black has just played ${blackPawn[0]}7-${blackPawn}. Capture that pawn en passant.`,
      fen,
      answers: answersFor(fen, from, to),
      hint: `Move your ${from} pawn diagonally to ${to}.`,
    },
  ];
}

function transformedLesson(
  steps: LessonStep[],
  opts: { mirror: boolean; flipRanks: boolean; df?: number; dr?: number },
): LessonStep[] {
  return steps.map((step) => {
    if (!("fen" in step) || !step.fen) return step;
    const fen = transformFen(step.fen, opts);
    if (!fen) throw new Error("transform left the board");
    const map = (square: string) => mapSquare(square, opts);

    if (step.kind === "explain") {
      return {
        ...step,
        fen,
        highlights: step.highlights
          ?.map((square) => map(square))
          .filter((square): square is string => Boolean(square)),
        text: rewriteSquares(step.text, map),
      };
    }

    if (step.kind === "move") {
      const answers = step.answers.map((answer) => {
        if (/^[a-h][1-8][a-h][1-8]/.test(answer)) {
          const from = map(answer.slice(0, 2));
          const dest = map(answer.slice(2, 4));
          if (!from || !dest) throw new Error("transform broke an answer");
          return `${from}${dest}${answer.slice(4)}`;
        }
        return rewriteSquares(answer, map);
      });
      const uci = answers.find((answer) => /^[a-h][1-8][a-h][1-8]/.test(answer));
      if (uci) {
        const computed = answersFor(fen, uci.slice(0, 2), uci.slice(2, 4), uci[4]);
        return {
          ...step,
          fen,
          answers: computed,
          text: rewriteSquares(step.text, map),
          hint: step.hint ? rewriteSquares(step.hint, map) : step.hint,
          reply: step.reply ? rewriteSquares(step.reply, map) : step.reply,
        };
      }
      return {
        ...step,
        fen,
        answers,
        text: rewriteSquares(step.text, map),
        hint: step.hint ? rewriteSquares(step.hint, map) : step.hint,
      };
    }

    return {
      ...step,
      fen,
      text: rewriteSquares(step.text, map),
      hint: step.hint ? rewriteSquares(step.hint, map) : step.hint,
    };
  });
}

function tacticFromTemplate(template: LessonStep[]): LessonStep[] {
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const opts = {
      mirror: Math.random() < 0.5,
      flipRanks: Math.random() < 0.35,
      df: pick([0, 0, 0, -1, 1]),
      dr: pick([0, 0, 0, -1, 1]),
    };
    try {
      return transformedLesson(template, opts);
    } catch {
      // Try another orientation.
    }
  }
  return template;
}

function backRankLesson(): LessonStep[] {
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
  const from = `${rookFile}1`;
  const to = `${rookFile}8`;
  const mate = new Chess(fen);
  try {
    mate.move({ from, to });
  } catch {
    throw new Error("back rank move is illegal");
  }
  if (!mate.isCheckmate()) throw new Error("back rank is not mate");

  return [
    {
      kind: "explain",
      text: "A king hiding behind three unmoved pawns has no escape squares. A rook or queen arriving on that rank is instant checkmate.",
      fen,
    },
    {
      kind: "move",
      text: "Deliver checkmate in one move.",
      fen,
      answers: answersFor(fen, from, to),
      hint: "Bring the rook to the eighth rank.",
    },
  ];
}

function kingsAttack(a: string, b: string) {
  return Math.abs(fileOf(a) - fileOf(b)) <= 1 && Math.abs(rankOf(a) - rankOf(b)) <= 1;
}

function queenAttacks(from: string, to: string, blocked: Set<string>) {
  const df = fileOf(to) - fileOf(from);
  const dr = rankOf(to) - rankOf(from);
  if (df === 0 && dr === 0) return false;
  if (df !== 0 && dr !== 0 && Math.abs(df) !== Math.abs(dr)) return false;
  const stepF = Math.sign(df);
  const stepR = Math.sign(dr);
  let f = fileOf(from) + stepF;
  let r = rankOf(from) + stepR;
  while (f !== fileOf(to) || r !== rankOf(to)) {
    if (blocked.has(sq(f, r))) return false;
    f += stepF;
    r += stepR;
  }
  return true;
}

function kqkFen(size: BoardSize, whiteKing: string, queen: string, blackKing: string) {
  return fenFrom([
    { type: "k", color: "w", sq: whiteKing },
    { type: "q", color: "w", sq: queen },
    { type: "k", color: "b", sq: blackKing },
  ]);
}

function isPlayableKqk(fen: string, size: BoardSize) {
  let game: Chess;
  try {
    game = new Chess(fen);
  } catch {
    return false;
  }
  if (game.turn() !== "w") return false;
  if (game.isCheck() || game.isCheckmate() || game.isStalemate() || game.isInsufficientMaterial()) {
    return false;
  }
  const blackToMove = `${fen.split(" ")[0]} b - - 0 1`;
  let blackGame: Chess;
  try {
    blackGame = new Chess(blackToMove);
    if (blackGame.inCheck()) return false;
  } catch {
    return false;
  }
  const pieces = game.board().flat().filter(Boolean);
  if (pieces.length !== 3) return false;
  if (!pieces.every((cell) => cell && inBox(cell.square, size))) return false;

  const blackMoves = blackGame.moves({ verbose: true });
  const inBoxMoves = blackMoves.filter(
    (m) => inBox(m.from, size) && inBox(m.to, size),
  );
  return inBoxMoves.length > 0;
}

function edgeSquares(size: BoardSize) {
  return boxSquares(size).filter((square) => {
    const file = fileOf(square);
    const rank = rankOf(square);
    return file === 0 || rank === 1 || file === size - 1 || rank === size;
  });
}

function queenMateLesson(size: BoardSize): LessonStep[] {
  const squares = boxSquares(size);
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const blackKing = pick(size <= 4 ? edgeSquares(size) : squares);
    const whiteKing = pick(squares.filter((square) => square !== blackKing && !kingsAttack(square, blackKing)));
    const queen = pick(squares.filter((square) => square !== blackKing && square !== whiteKing));
    if (kingsAttack(whiteKing, blackKing)) continue;
    if (queenAttacks(queen, whiteKing, new Set([blackKing]))) continue;

    const fen = kqkFen(size, whiteKing, queen, blackKing);
    if (!isPlayableKqk(fen, size)) continue;

    const boxed = size <= 4;
    return [
      {
        kind: "explain",
        text: boxed
          ? "On this small board the edge is close. Checkmate means the king is attacked and has no safe square."
          : "With a queen and king against a lone king, shrink its box to the edge, then walk your king in to take the last escapes.",
        fen,
      },
      {
        kind: "goal",
        text: "Checkmate the black king. The computer plays the defending king.",
        fen,
        goal: "checkmate",
        hint: boxed
          ? "Cut the king off with the queen, then step your king closer."
          : "Keep the queen a knight's leap from the enemy king so it cannot approach, then bring your own king up.",
        engineSkill: 8,
      },
    ];
  }
  throw new Error("could not place a KQK lesson");
}

function rookAttacks(from: string, to: string, blocked: Set<string>) {
  const df = fileOf(to) - fileOf(from);
  const dr = rankOf(to) - rankOf(from);
  if (df === 0 && dr === 0) return false;
  if (df !== 0 && dr !== 0) return false;
  const stepF = Math.sign(df);
  const stepR = Math.sign(dr);
  let f = fileOf(from) + stepF;
  let r = rankOf(from) + stepR;
  while (f !== fileOf(to) || r !== rankOf(to)) {
    if (blocked.has(sq(f, r))) return false;
    f += stepF;
    r += stepR;
  }
  return true;
}

function bishopAttacks(from: string, to: string, blocked: Set<string>) {
  const df = fileOf(to) - fileOf(from);
  const dr = rankOf(to) - rankOf(from);
  if (df === 0 || dr === 0 || Math.abs(df) !== Math.abs(dr)) return false;
  const stepF = Math.sign(df);
  const stepR = Math.sign(dr);
  let f = fileOf(from) + stepF;
  let r = rankOf(from) + stepR;
  while (f !== fileOf(to) || r !== rankOf(to)) {
    if (blocked.has(sq(f, r))) return false;
    f += stepF;
    r += stepR;
  }
  return true;
}

/** True when the piece on `from` attacks `to` (queen-style: any distance). */
function slidingAttacks(from: string, to: string, blocked: Set<string>) {
  return (
    queenAttacks(from, to, blocked) ||
    rookAttacks(from, to, blocked) ||
    bishopAttacks(from, to, blocked)
  );
}

function matesWithFen(size: BoardSize, pieces: { white: Piece[]; blackKing: string }) {
  return fenFrom([...pieces.white, { type: "k", color: "b", sq: pieces.blackKing }]);
}

function isPlayableMateStart(fen: string, size: BoardSize) {
  let game: Chess;
  try {
    game = new Chess(fen);
  } catch {
    return false;
  }
  if (game.turn() !== "w") return false;
  if (game.isCheck() || game.isCheckmate() || game.isStalemate() || game.isInsufficientMaterial()) {
    return false;
  }
  const blackToMove = `${fen.split(" ")[0]} b - - 0 1`;
  let blackGame: Chess;
  try {
    blackGame = new Chess(blackToMove);
    if (blackGame.inCheck()) return false;
  } catch {
    return false;
  }
  const cells = game.board().flat().filter(Boolean);
  if (!cells.every((cell) => cell && inBox(cell.square, size))) return false;

  const blackMoves = blackGame.moves({ verbose: true });
  const inBoxMoves = blackMoves.filter(
    (m) => inBox(m.from, size) && inBox(m.to, size),
  );
  return inBoxMoves.length > 0;
}

/**
 * Shared generator for the mating-material lessons (KQK / KRK / KRRK / KBBK).
 * Places the white pieces and the lone black king inside the teaching box,
 * rejects anything already decided, and returns explain + checkmate-goal steps.
 */
function mateLesson(
  size: BoardSize,
  material: { type: PieceSymbol; count: number }[],
  copy: { explain: string; hint: string; goalText: string },
): LessonStep[] {
  const squares = boxSquares(size);
  const blockedOf = (white: Piece[], blackKing: string) =>
    new Set([...white.map((p) => p.sq), blackKing]);

  for (let attempt = 0; attempt < 120; attempt += 1) {
    const blackKing = pick(size <= 4 ? edgeSquares(size) : squares);
    const white: Piece[] = [{ type: "k", color: "w", sq: "" }];
    // White king first: never adjacent to the black king.
    white[0]!.sq = pick(
      squares.filter((square) => square !== blackKing && !kingsAttack(square, blackKing)),
    );
    // Then the mating material, never on an occupied square and never giving
    // check already (isPlayableMateStart re-checks, this just biases placements).
    const used = new Set<string>([white[0]!.sq, blackKing]);
    let ok = true;
    for (const { type, count } of material) {
      for (let i = 0; i < count; i += 1) {
        const options = squares.filter((square) => !used.has(square));
        if (options.length === 0) {
          ok = false;
          break;
        }
        const square = pick(options);
        used.add(square);
        white.push({ type, color: "w", sq: square });
      }
      if (!ok) break;
    }
    if (!ok) continue;

    // Two bishops only mate from opposite colours — reject same-colour pairs.
    if (material.some((m) => m.type === "b" && m.count === 2)) {
      const bishops = white.slice(1).filter((p) => p.type === "b");
      const sameColour =
        (fileOf(bishops[0]!.sq) + rankOf(bishops[0]!.sq) + fileOf(bishops[1]!.sq) + rankOf(bishops[1]!.sq)) % 2 === 0;
      if (sameColour) continue;
    }

    // The material must not already attack the black king (no cheap started mates).
    const blocked = blockedOf(white, blackKing);
    if (
      white
        .slice(1)
        .some((piece) => piece.type === "k" ? false : slidingAttacks(piece.sq, blackKing, blocked))
    ) {
      continue;
    }

    const fen = matesWithFen(size, { white, blackKing });
    if (!isPlayableMateStart(fen, size)) continue;

    return [
      { kind: "explain", text: copy.explain, fen },
      {
        kind: "goal",
        text: copy.goalText,
        fen,
        goal: "checkmate",
        hint: copy.hint,
        engineSkill: 8,
      },
    ];
  }
  throw new Error(`could not place a mate lesson (${material.map((m) => m.type.repeat(m.count)).join("")} on ${size}×${size})`);
}

function rookMateLesson(size: BoardSize): LessonStep[] {
  return mateLesson(
    size,
    [{ type: "r", count: 1 }],
    {
      explain:
        size <= 4
          ? "A rook checks along whole ranks and files. On this small board the edge is close, so the rook can quickly trap the king."
          : "With a rook and king against a lone king, push the enemy king to the edge with the rook, then bring your king up to take the escape squares.",
      goalText: "Checkmate the black king. The computer plays the defending king.",
      hint:
        size <= 4
          ? "Cut the king off along a rank or file, then step your king closer."
          : "Use the rook to shrink the king's box — a knight's-leap cut-off works best — then walk your king in.",
    },
  );
}

function twoRookMateLesson(size: BoardSize): LessonStep[] {
  return mateLesson(
    size,
    [{ type: "r", count: 2 }],
    {
      explain:
        "Two rooks can mate without the king's help: one rook cuts the king off on a rank or file while the other steps in to check. March the enemy king to the edge like a ladder.",
      goalText: "Checkmate the black king using the two-rook ladder.",
      hint: "Move the rook that is NOT being attacked — ladder the king to the edge, one rank or file at a time.",
    },
  );
}

function twoBishopMateLesson(size: BoardSize): LessonStep[] {
  return mateLesson(
    size,
    [{ type: "b", count: 2 }],
    {
      explain:
        "Two bishops cover the two diagonal colours between them. Walk the enemy king into a corner using both diagonals, then close the net with your king.",
      goalText: "Checkmate the black king with the two bishops.",
      hint: "Keep the bishops side by side on adjacent diagonals and push the king to a corner; your king seals the last squares.",
    },
  );
}

function forkLesson(): LessonStep[] {
  const fork = pick(["d6", "c7", "e7", "b5", "f5", "c5"]);
  const attacks = knightFrom(fork);
  if (attacks.length < 3) throw new Error("bad fork square");
  const [kingSq, rookSq] = shuffle(attacks).slice(0, 2);
  const from = pick(knightFrom(fork).filter((square) => square !== kingSq && square !== rookSq));
  const whiteKing = pick(
    boxSquares(8).filter(
      (square) => square !== from && square !== fork && square !== kingSq && square !== rookSq,
    ),
  );
  const fen = fenFrom([
    { type: "n", color: "w", sq: from },
    { type: "k", color: "w", sq: whiteKing },
    { type: "k", color: "b", sq: kingSq },
    { type: "r", color: "b", sq: rookSq },
  ]);
  const after = new Chess(fen);
  try {
    after.move({ from, to: fork });
  } catch {
    throw new Error("fork move is illegal");
  }
  if (!after.inCheck()) throw new Error("fork is not check");

  return [
    {
      kind: "explain",
      text: "A fork attacks two pieces at once. Your opponent can only save one. Knights are the classic forking piece because their L-shape is hard to see.",
      fen,
    },
    {
      kind: "move",
      text: "Fork the black king and rook with your knight.",
      fen,
      answers: answersFor(fen, from, fork),
      hint: `Find one square that attacks both ${kingSq} and ${rookSq}.`,
    },
  ];
}

function pinLesson(): LessonStep[] {
  const file = pick([0, 1, 2, 3, 4, 5, 6, 7]);
  const kingRank = pick([8, 7]);
  const knightRank = pick([3, 4, 5, 6].filter((rank) => rank < kingRank));
  const rookRank = pick([1, 2].filter((rank) => rank < knightRank));
  const kingSq = sq(file, kingRank);
  const knightSq = sq(file, knightRank);
  const from = sq(file === 0 ? 7 : 0, rookRank);
  const to = sq(file, rookRank);
  const whiteKing = pick(["g1", "b1", "h1", "a1"].filter((square) => square !== from && square !== to));
  const fen = fenFrom([
    { type: "r", color: "w", sq: from },
    { type: "k", color: "w", sq: whiteKing },
    { type: "n", color: "b", sq: knightSq },
    { type: "k", color: "b", sq: kingSq },
  ]);

  return [
    {
      kind: "explain",
      text: "A pin freezes a piece because moving it would expose something more valuable behind it. Pin first, then pile on more attackers.",
      fen,
    },
    {
      kind: "move",
      text: "Pin the black knight against its king.",
      fen,
      answers: answersFor(fen, from, to),
      hint: "Slide your rook onto the same file as the knight and the king.",
    },
  ];
}

const GENERATORS: Record<string, () => LessonStep[]> = {
  rook: rookLesson,
  bishop: bishopLesson,
  queen: queenLesson,
  knight: knightLesson,
  pawn: pawnLesson,
  castling: castlingLesson,
  promotion: promotionLesson,
  "en-passant": enPassantLesson,
  "back-rank": backRankLesson,
  "queen-mate-4": () => queenMateLesson(4),
  "queen-mate": () => queenMateLesson(6),
  "queen-mate-8": () => queenMateLesson(8),
  "rook-mate-4": () => rookMateLesson(4),
  "rook-mate": () => rookMateLesson(6),
  "rook-mate-8": () => rookMateLesson(8),
  "two-rook-mate-4": () => twoRookMateLesson(4),
  "two-rook-mate": () => twoRookMateLesson(6),
  "two-rook-mate-8": () => twoRookMateLesson(8),
  "two-bishop-mate-4": () => twoBishopMateLesson(4),
  "two-bishop-mate": () => twoBishopMateLesson(6),
  "two-bishop-mate-8": () => twoBishopMateLesson(8),
  fork: forkLesson,
  pin: pinLesson,
};

function stepIsPlayable(step: LessonStep, boardSize: BoardSize) {
  if (!("fen" in step) || !step.fen) return step.kind === "explain";
  try {
    new Chess(step.fen);
  } catch {
    return false;
  }
  if (step.kind === "goal") return goalStepIsWinnable(step, boardSize);
  if (step.kind !== "move") return true;
  return step.answers.some((answer) => {
    const copy = new Chess(step.fen);
    try {
      if (/^[a-h][1-8][a-h][1-8]/.test(answer)) {
        return Boolean(
          copy.move({
            from: answer.slice(0, 2),
            to: answer.slice(2, 4),
            promotion: answer[4] || "q",
          }),
        );
      }
      return Boolean(copy.move(answer));
    } catch {
      return false;
    }
  });
}

export function generateLesson(template: Lesson): Lesson {
  const generate = GENERATORS[template.id];
  if (!generate) return structuredClone(template);

  for (let attempt = 0; attempt < 16; attempt += 1) {
    try {
      const steps = generate();
      if (steps.length > 0 && steps.every((step) => stepIsPlayable(step, template.boardSize))) {
        return { ...template, steps };
      }
    } catch {
      // A random placement can be illegal; try again.
    }
  }

  return structuredClone(template);
}

function practiceFromPuzzle(puzzle: Puzzle): LessonStep | null {
  const uci = puzzle.solution[0];
  if (!uci || uci.length < 4) return null;
  try {
    const answers = answersFor(puzzle.fen, uci.slice(0, 2), uci.slice(2, 4), uci[4]);
    let reply: string | undefined;
    if (puzzle.solution[1]) {
      try {
        const after = new Chess(puzzle.fen);
        after.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4] || "q",
        });
        const opp = puzzle.solution[1];
        const played = after.move({
          from: opp.slice(0, 2),
          to: opp.slice(2, 4),
          promotion: opp[4] || "q",
        });
        reply = played.san;
      } catch {
        reply = undefined;
      }
    }
    return {
      kind: "move",
      text: "Now try this position from a real game. Find the key move.",
      fen: puzzle.fen,
      answers,
      hint: puzzle.themes.slice(0, 2).join(", ") || "Look for a forcing move.",
      reply,
    };
  } catch {
    return null;
  }
}

/**
 * Same as generateLesson, then (for full-board topics) appends one live
 * Lichess puzzle so the student sees a new real-game position each visit.
 */
export async function generateLessonAsync(template: Lesson): Promise<Lesson> {
  const lesson = generateLesson(template);
  const angle = LICHESS_THEME[template.id];
  if (!angle || template.boardSize !== 8) return lesson;

  try {
    const puzzles = await fetchLichessPuzzles({
      count: 10,
      angle,
      difficulty: "easiest",
    });
    const practice = puzzles
      .sort((a, b) => a.solution.length - b.solution.length)
      .map(practiceFromPuzzle)
      .find((step) => step && stepIsPlayable(step, template.boardSize));
    if (!practice) return lesson;
    return { ...lesson, steps: [...lesson.steps, practice] };
  } catch {
    return lesson;
  }
}
