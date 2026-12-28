import { LEGAL_MATE, LEGAL_START } from "@/lib/famousGames";
import {
  fetchLichessDaily,
  istCalendarDay,
  type DailyTactic,
} from "@/lib/puzzles/lichess";
import { DynamoService } from "@/server/aws/dynamoService";

const PUZZLES_TABLE = process.env.DDB_PUZZLES_TABLE || "Puzzles";

const FALLBACK: DailyTactic = {
  fen: LEGAL_START,
  moves: LEGAL_MATE,
  side: "White",
  theme: "Legal’s mate",
  day: "fallback",
};

type StoredDaily = DailyTactic & { puzzleId: string };

function keyFor(day: string) {
  return `landing-daily#${day}`;
}

export async function dailyLandingTactic(): Promise<DailyTactic> {
  const day = istCalendarDay();
  const stored = await DynamoService.getItem<StoredDaily>(PUZZLES_TABLE, {
    puzzleId: keyFor(day),
  }).catch(() => null);

  if (stored?.fen && stored.moves?.length) {
    return {
      fen: stored.fen,
      moves: stored.moves,
      side: stored.side,
      theme: stored.theme,
      day: stored.day,
      lichessId: stored.lichessId,
    };
  }

  const fresh = await fetchLichessDaily().catch(() => null);
  const tactic = fresh ?? { ...FALLBACK, day };
  await DynamoService.putItem(PUZZLES_TABLE, {
    puzzleId: keyFor(day),
    fen: tactic.fen,
    moves: tactic.moves,
    side: tactic.side,
    theme: tactic.theme,
    day,
    lichessId: tactic.lichessId,
    source: "landing-daily",
  }).catch(() => undefined);

  return tactic;
}
