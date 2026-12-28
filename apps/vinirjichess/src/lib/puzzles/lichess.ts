/**
 * Live puzzles from the public Lichess API.
 *
 * Anonymous `GET /api/puzzle/batch/{angle}` returns a random set (up to 50).
 * We convert PGN + initialPly into the FEN + UCI line our trainer expects.
 * No Lichess account is required.
 */

import { Chess } from "chess.js";
import { ratingBandFor, type Puzzle } from "@/server/types/Puzzle";
import { fenIsReadyPuzzleStart } from "./playable";

const LICHESS = "https://lichess.org";
const USER_AGENT = "vinirjichess/0.1 (Vinirji Chess demo)";

export type LichessDifficulty = "easiest" | "easier" | "normal" | "harder" | "hardest";

interface LichessPuzzleAndGame {
  game: { pgn: string };
  puzzle: {
    id: string;
    rating: number;
    solution: string[];
    themes: string[];
    initialPly: number;
  };
}

function pgnSans(pgn: string) {
  return pgn
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\$\d+/g, " ")
    .replace(/\d+\.(\.\.)?/g, " ")
    .split(/\s+/)
    .filter((token) => token && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token));
}

function firstMoveLegal(fen: string, uci: string) {
  const chess = new Chess(fen);
  try {
    return Boolean(
      chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || "q",
      }),
    );
  } catch {
    return false;
  }
}

export function puzzleFromLichess(entry: LichessPuzzleAndGame): Puzzle | null {
  const sans = pgnSans(entry.game.pgn);
  const solution = entry.puzzle.solution;
  if (!sans.length || !solution?.length) return null;

  const tryCounts = [entry.puzzle.initialPly + 1, entry.puzzle.initialPly, sans.length];
  for (const count of tryCounts) {
    const chess = new Chess();
    let ok = true;
    for (let i = 0; i < count && i < sans.length; i += 1) {
      try {
        chess.move(sans[i]);
      } catch {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const fen = chess.fen();
    if (!fenIsReadyPuzzleStart(fen)) continue;
    if (!firstMoveLegal(fen, solution[0])) continue;
    return {
      puzzleId: `lichess-${entry.puzzle.id}`,
      fen,
      solution,
      rating: entry.puzzle.rating,
      themes: entry.puzzle.themes ?? [],
      ratingBand: ratingBandFor(entry.puzzle.rating),
      source: "lichess",
    };
  }

  return null;
}

export function difficultyForRating(rating: number): LichessDifficulty {
  if (rating < 800) return "easiest";
  if (rating < 1100) return "easier";
  if (rating < 1500) return "normal";
  if (rating < 1800) return "harder";
  return "hardest";
}

export async function fetchLichessPuzzles(opts: {
  count: number;
  angle?: string;
  difficulty?: LichessDifficulty;
}): Promise<Puzzle[]> {
  const angle = opts.angle ?? "mix";
  const nb = Math.min(50, Math.max(1, Math.floor(opts.count)));
  const url = new URL(`/api/puzzle/batch/${encodeURIComponent(angle)}`, LICHESS);
  url.searchParams.set("nb", String(nb));
  if (opts.difficulty) url.searchParams.set("difficulty", opts.difficulty);

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Lichess puzzle API returned ${res.status}`);
  }

  const data = (await res.json()) as { puzzles?: LichessPuzzleAndGame[] };
  const raw = Array.isArray(data.puzzles) ? data.puzzles : [];
  const out: Puzzle[] = [];
  const seen = new Set<string>();

  for (const entry of raw) {
    const puzzle = puzzleFromLichess(entry);
    if (!puzzle || seen.has(puzzle.fen)) continue;
    seen.add(puzzle.fen);
    out.push(puzzle);
  }

  return out;
}

export function istCalendarDay() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function uciLineToSans(fen: string, ucis: string[]) {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (const uci of ucis) {
    try {
      const move = chess.move({
        from: uci.slice(0, 2) as never,
        to: uci.slice(2, 4) as never,
        promotion: uci[4] || undefined,
      });
      if (!move) break;
      sans.push(move.san);
    } catch {
      break;
    }
  }
  return sans;
}

export type DailyTactic = {
  fen: string;
  moves: string[];
  side: "White" | "Black";
  theme: string;
  day: string;
  lichessId?: string;
};

export async function fetchLichessDaily(): Promise<DailyTactic | null> {
  const res = await fetch(new URL("/api/puzzle/daily", LICHESS), {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const entry = (await res.json()) as LichessPuzzleAndGame;
  const puzzle = puzzleFromLichess(entry);
  if (!puzzle) return null;
  const moves = uciLineToSans(puzzle.fen, puzzle.solution);
  if (moves.length === 0) return null;
  const side = puzzle.fen.split(" ")[1] === "b" ? "Black" : "White";
  const theme = (puzzle.themes[0] || "tactic").replace(/([A-Z])/g, " $1").trim();
  return {
    fen: puzzle.fen,
    moves,
    side,
    theme,
    day: istCalendarDay(),
    lichessId: puzzle.puzzleId.replace(/^lichess-/, ""),
  };
}
