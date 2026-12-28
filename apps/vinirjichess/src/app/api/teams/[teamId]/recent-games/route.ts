import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";
import { TeamDatabaseService } from "@/server/services/TeamDatabaseService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Any team member can see a slim recent-games feed for the Overview hub. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    await TeamService.requireMember(teamId, profile.uid);

    const url = new URL(req.url);
    const limitRaw = Number(url.searchParams.get("limit") ?? "12");
    const limit = Number.isFinite(limitRaw)
      ? Math.min(50, Math.max(1, Math.floor(limitRaw)))
      : 12;
    const pageRaw = Number(url.searchParams.get("page") ?? "1");
    const page = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1;

    const database = await TeamDatabaseService.loadPaged(teamId, {
      lite: true,
      includeTournaments: false,
      membersPage: 1,
      membersPageSize: 1,
      gamesPage: page,
      gamesPageSize: limit,
    });

    return NextResponse.json(
      { games: database.games.items, total: database.games.total },
      { headers: { "Cache-Control": "private, max-age=15" } },
    );
  } catch (err) {
    return handleRouteError(err, "teams/recent-games");
  }
}
