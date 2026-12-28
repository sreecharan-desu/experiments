import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamPlayRequestService } from "@/server/services/TeamPlayRequestService";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    const games = await TeamPlayRequestService.listLiveGames(teamId, profile);
    return NextResponse.json({ games });
  } catch (err) {
    return handleRouteError(err, "teams/live-games/list");
  }
}
