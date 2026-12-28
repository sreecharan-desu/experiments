import { NextResponse } from "next/server";
import { PuzzleService } from "@/server/services/PuzzleService";
import { handleRouteError, requireProfile } from "@/server/auth";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rateLimit";

export async function GET(req: Request) {
  try {
    const profile = await requireProfile(req);
    const limited = checkRateLimit(`puzzle-batch:${profile.uid}`, RATE_LIMITS.PUZZLE_BATCH);
    if (!limited.success) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }
    const count = Math.min(
      60,
      Math.max(10, Number(new URL(req.url).searchParams.get("count") ?? 40)),
    );
    const excludeParam = new URL(req.url).searchParams.get("exclude");
    const excludeIds = excludeParam
      ? excludeParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const { rating, puzzles } = await PuzzleService.batchFor(profile, count, excludeIds);

    return NextResponse.json({ rating, puzzles });
  } catch (err) {
    return handleRouteError(err, "puzzles/batch");
  }
}
