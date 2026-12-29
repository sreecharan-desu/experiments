import { LEGAL_MATE, LEGAL_START } from "@/lib/famousGames";
import {
  istCalendarDay,
  uciLineToSans,
  type DailyTactic,
} from "@/lib/puzzles/lichess";
import { fenIsReadyPuzzleStart } from "@/lib/puzzles/playable";
import { STARTER_PUZZLES } from "@/lib/puzzles/starterPuzzles";

/** Static export (no API routes): serve the daily tactic from bundled puzzles. */
export const STATIC_PREVIEW = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";

function bundledTactics(): DailyTactic[] {
  const day = istCalendarDay();
  const tactics: DailyTactic[] = [
    { fen: LEGAL_START, moves: LEGAL_MATE, side: "White", theme: "Legal’s mate", day },
  ];
  for (const p of STARTER_PUZZLES) {
    if (!fenIsReadyPuzzleStart(p.fen)) continue;
    const moves = uciLineToSans(p.fen, p.solution);
    if (moves.length !== p.solution.length) continue;
    tactics.push({
      fen: p.fen,
      moves,
      side: p.fen.split(" ")[1] === "b" ? "Black" : "White",
      theme: (p.themes[0] || "tactic").replace(/([A-Z])/g, " $1").trim(),
      day,
    });
  }
  return tactics;
}

/** Same tactic all day (IST), rotating through the bundled set. */
export function bundledDailyTactic(): DailyTactic {
  const list = bundledTactics();
  const n = Number(istCalendarDay().replaceAll("-", "")) || 0;
  return list[n % list.length];
}

/** Daily tactic: the API when running the full app, bundled data in the static preview. */
export async function loadDailyTactic(): Promise<DailyTactic | null> {
  if (STATIC_PREVIEW) return bundledDailyTactic();
  const res = await fetch("/api/puzzles/daily", { cache: "no-store" });
  return res.ok ? ((await res.json()) as DailyTactic) : null;
}
