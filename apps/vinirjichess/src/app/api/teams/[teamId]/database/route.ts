import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";
import { TeamDatabaseService } from "@/server/services/TeamDatabaseService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function intParam(url: URL, name: string, fallback: number) {
  const raw = Number(url.searchParams.get(name));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : fallback;
}

/** Leader-only team database. Default is a fast lite+paged payload for the UI.
 *  Pass `download=1` for the full JSON export (includes PGN / all pages). */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    const team = await TeamService.requireLeader(teamId, profile);

    const url = new URL(req.url);
    const download = url.searchParams.get("download") === "1";
    const slug =
      team.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48) || "team";

    if (download) {
      const database = await TeamDatabaseService.load(teamId);
      return NextResponse.json(database, {
        headers: {
          "Content-Disposition": `attachment; filename="vinirji-${slug}-database.json"`,
        },
      });
    }

    const database = await TeamDatabaseService.loadPaged(teamId, {
      lite: true,
      includeTournaments: false,
      membersPage: intParam(url, "membersPage", 1),
      membersPageSize: intParam(url, "membersPageSize", 24),
      gamesPage: intParam(url, "gamesPage", 1),
      gamesPageSize: intParam(url, "gamesPageSize", 12),
    });

    return NextResponse.json(database, {
      headers: {
        // Short private cache so tab re-clicks feel instant during a session.
        "Cache-Control": "private, max-age=15",
      },
    });
  } catch (err) {
    return handleRouteError(err, "teams/database");
  }
}
