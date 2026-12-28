import { NextResponse } from "next/server";
import { PuzzleService } from "@/server/services/PuzzleService";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { handleRouteError, requireProfile } from "@/server/auth";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rateLimit";
import { DEFAULT_RATING } from "@/lib/constants";
import { PUZZLE_MODES, type PuzzleMode } from "@/server/types/Puzzle";
import { resolvePlayerPhoto } from "@/server/playerPhotos";

const userService = new UserService(new DynamoUserRepository());

export async function GET(req: Request) {
  try {
    const profile = await requireProfile(req);
    const limited = checkRateLimit(`puzzle-lb:${profile.uid}`, RATE_LIMITS.PUZZLE_LEADERBOARD);
    if (!limited.success) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    const requested = new URL(req.url).searchParams.get("mode") ?? "rush";
    const mode: PuzzleMode = requested in PUZZLE_MODES ? (requested as PuzzleMode) : "rush";

    const runs = await PuzzleService.leaderboard(mode);

    const entries = await Promise.all(
      runs.map(async (run) => {
        const user = await userService.getUser(run.userId).catch(() => null);
        return {
          userId: run.userId,
          username: user?.username ?? "unknown",
          name: user?.name,
          photoURL: await resolvePlayerPhoto({
            uid: run.userId,
            username: user?.username,
            stored: user?.photoURL,
          }),
          puzzleRating: user?.puzzleRating ?? DEFAULT_RATING,
          score: run.score,
          bestStreak: run.bestStreak,
          createdAt: run.createdAt,
        };
      }),
    );

    return NextResponse.json({ mode, entries });
  } catch (err) {
    return handleRouteError(err, "puzzles/leaderboard");
  }
}
