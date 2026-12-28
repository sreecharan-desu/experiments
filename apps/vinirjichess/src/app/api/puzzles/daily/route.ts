import { NextResponse } from "next/server";
import { dailyLandingTactic } from "@/server/services/DailyTactic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const tactic = await dailyLandingTactic();
  return NextResponse.json(tactic, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
