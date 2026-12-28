import {
  Chess,
  validateFen,
  type Color,
  type PieceSymbol,
  type Square,
} from "chess.js";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const EMPTY_FEN = "8/8/8/8/8/8/8/8 w - - 0 1";

export type SetupPiece = { type: PieceSymbol; color: Color };

type FenParts = {
  board: string;
  turn: string;
  castle: string;
  ep: string;
  half: string;
  full: string;
};

export function parseFenParts(fen: string): FenParts {
  const bits = fen.trim().split(/\s+/);
  return {
    board: bits[0] || "8/8/8/8/8/8/8/8",
    turn: bits[1] === "b" ? "b" : "w",
    castle: bits[2] || "-",
    ep: bits[3] || "-",
    half: bits[4] && /^\d+$/.test(bits[4]) ? bits[4] : "0",
    full: bits[5] && /^\d+$/.test(bits[5]) ? bits[5] : "1",
  };
}

export function joinFen(parts: FenParts): string {
  const castle = parts.castle && parts.castle !== "-" ? sortCastle(parts.castle) : "-";
  return `${parts.board} ${parts.turn} ${castle} ${parts.ep || "-"} ${parts.half} ${parts.full}`;
}

function sortCastle(raw: string) {
  const order = ["K", "Q", "k", "q"] as const;
  const set = new Set(raw.split(""));
  const next = order.filter((ch) => set.has(ch)).join("");
  return next || "-";
}

export function loadSetup(fen: string): Chess {
  const chess = new Chess();
  try {
    chess.load(fen, { skipValidation: true });
  } catch {
    chess.clear();
  }
  return chess;
}

function kingCount(chess: Chess) {
  let white = 0;
  let black = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell?.type !== "k") continue;
      if (cell.color === "w") white += 1;
      else black += 1;
    }
  }
  return { white, black };
}

/**
 * True when the side to move is already attacking the other king.
 * That FEN is illegal — the previous player would have been in check.
 */
function alreadyGivingCheck(chess: Chess): boolean {
  const opponent: Color = chess.turn() === "w" ? "b" : "w";
  let king: Square | null = null;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === "k" && cell.color === opponent) {
        king = cell.square;
        break;
      }
    }
    if (king) break;
  }
  if (!king) return true;
  try {
    return chess.isAttacked(king, chess.turn());
  } catch {
    return true;
  }
}

const START_FEN_KEY = "vinirji.startFen";

/** True when Stockfish / play-vs-computer can use this FEN. */
export function isPlayableFen(fen: string): boolean {
  const check = validateFen(fen);
  if (!check.ok) return false;
  try {
    const chess = new Chess(fen);
    const kings = kingCount(chess);
    if (kings.white !== 1 || kings.black !== 1) return false;
    if (alreadyGivingCheck(chess)) return false;
    return true;
  } catch {
    return false;
  }
}

/** Decode a pasted or URL FEN and accept it only when the position is legal. */
export function parsePlayableFen(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parsed = tryParseFen(raw.replace(/\+/g, " "));
  if (!parsed || !isPlayableFen(parsed)) return null;
  try {
    return new Chess(parsed).fen();
  } catch {
    return null;
  }
}

export function rememberStartFen(fen: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(START_FEN_KEY, fen);
  } catch {
    /* private mode */
  }
}

export function readRememberedStartFen(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return parsePlayableFen(sessionStorage.getItem(START_FEN_KEY));
  } catch {
    return null;
  }
}

export function forgetStartFen() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(START_FEN_KEY);
  } catch {
    /* private mode */
  }
}

function pieceLetter(piece: SetupPiece) {
  return piece.color === "w" ? piece.type.toUpperCase() : piece.type;
}

function parseBoard(boardFen: string): (string | null)[][] {
  const ranks = boardFen.split("/");
  while (ranks.length < 8) ranks.push("8");
  return ranks.slice(0, 8).map((rank) => {
    const row: (string | null)[] = [];
    for (const ch of rank) {
      if (ch >= "1" && ch <= "8") {
        for (let i = 0; i < Number(ch); i += 1) row.push(null);
      } else {
        row.push(ch);
      }
    }
    while (row.length < 8) row.push(null);
    return row.slice(0, 8);
  });
}

function serializeBoard(grid: (string | null)[][]): string {
  return grid
    .map((row) => {
      let out = "";
      let empty = 0;
      for (const cell of row) {
        if (!cell) {
          empty += 1;
        } else {
          if (empty) {
            out += String(empty);
            empty = 0;
          }
          out += cell;
        }
      }
      if (empty) out += String(empty);
      return out || "8";
    })
    .join("/");
}

function gridAt(grid: (string | null)[][], square: Square) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return { row: 7 - rank, col: file };
}

function pawnOnBackRank(type: PieceSymbol | string, square: Square) {
  const rank = square[1];
  if (rank !== "1" && rank !== "8") return false;
  return type === "p" || type === "P";
}

export function placePiece(fen: string, square: Square, piece: SetupPiece | null): string {
  if (piece && pawnOnBackRank(piece.type, square)) return fen;
  const parts = parseFenParts(fen);
  const grid = parseBoard(parts.board);
  const { row, col } = gridAt(grid, square);
  if (row < 0 || row > 7 || col < 0 || col > 7) return fen;

  if (piece?.type === "k") {
    const letter = pieceLetter(piece);
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        if (grid[r]?.[c] === letter) grid[r][c] = null;
      }
    }
  }

  grid[row]![col] = piece ? pieceLetter(piece) : null;
  return joinFen({ ...parts, board: serializeBoard(grid) });
}

export function relocatePiece(fen: string, from: Square, to: Square): string {
  if (from === to) return fen;
  const parts = parseFenParts(fen);
  const grid = parseBoard(parts.board);
  const a = gridAt(grid, from);
  const b = gridAt(grid, to);
  const moving = grid[a.row]?.[a.col] ?? null;
  if (!moving) return fen;
  if (pawnOnBackRank(moving, to)) return fen;
  grid[a.row]![a.col] = null;
  grid[b.row]![b.col] = moving;
  return joinFen({ ...parts, board: serializeBoard(grid) });
}

export function setTurn(fen: string, turn: Color): string {
  return joinFen({ ...parseFenParts(fen), turn });
}

export function setCastleFlag(fen: string, flag: "K" | "Q" | "k" | "q", on: boolean): string {
  const parts = parseFenParts(fen);
  const set = new Set(parts.castle === "-" ? [] : parts.castle.split(""));
  if (on) set.add(flag);
  else set.delete(flag);
  return joinFen({ ...parts, castle: [...set].join("") || "-" });
}

export function castleFlags(fen: string): Record<"K" | "Q" | "k" | "q", boolean> {
  const { castle } = parseFenParts(fen);
  return {
    K: castle.includes("K"),
    Q: castle.includes("Q"),
    k: castle.includes("k"),
    q: castle.includes("q"),
  };
}

export function setEnPassant(fen: string, ep: string): string {
  const value = ep.trim().toLowerCase();
  const valid = value === "-" || /^[a-h][36]$/.test(value);
  return joinFen({ ...parseFenParts(fen), ep: valid ? value : "-" });
}

export function setMoveNumber(fen: string, n: number): string {
  const full = String(Math.max(1, Math.min(9999, Math.floor(n) || 1)));
  return joinFen({ ...parseFenParts(fen), full });
}

export function clearBoard(fen: string): string {
  const parts = parseFenParts(fen);
  return joinFen({ ...parts, board: "8/8/8/8/8/8/8/8", castle: "-", ep: "-" });
}

/** Swap every piece's colour and the side to move. */
export function swapColors(fen: string): string {
  const parts = parseFenParts(fen);
  const grid = parseBoard(parts.board).map((row) =>
    row.map((cell) => {
      if (!cell) return null;
      return cell === cell.toUpperCase() ? cell.toLowerCase() : cell.toUpperCase();
    }),
  );
  const castle = parts.castle
    .split("")
    .map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()))
    .join("");
  const ep =
    parts.ep === "-"
      ? "-"
      : `${parts.ep[0]}${parts.ep[1] === "3" ? "6" : parts.ep[1] === "6" ? "3" : parts.ep[1]}`;
  return joinFen({
    ...parts,
    board: serializeBoard(grid),
    turn: parts.turn === "w" ? "b" : "w",
    castle,
    ep,
  });
}

/** Mirror files (a↔h) so kingside and queenside swap. */
export function mirrorFiles(fen: string): string {
  const parts = parseFenParts(fen);
  const grid = parseBoard(parts.board).map((row) => [...row].reverse());
  const castleMap: Record<string, string> = { K: "Q", Q: "K", k: "q", q: "k" };
  const castle = parts.castle
    .split("")
    .map((ch) => castleMap[ch] ?? ch)
    .join("");
  const ep =
    parts.ep === "-"
      ? "-"
      : `${String.fromCharCode(97 + (7 - (parts.ep.charCodeAt(0) - 97)))}${parts.ep[1]}`;
  return joinFen({ ...parts, board: serializeBoard(grid), castle, ep });
}

export function tryParseFen(raw: string): string | null {
  const fen = raw.trim().replace(/\s+/g, " ");
  if (!fen) return null;
  const parts = parseFenParts(fen);
  if (parseBoard(parts.board).length !== 8) return null;
  return joinFen(parts);
}
