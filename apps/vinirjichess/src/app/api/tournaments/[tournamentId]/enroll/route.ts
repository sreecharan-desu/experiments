import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";
import { TournamentService } from "@/server/services/TournamentService";

/** Leader puts the current team roster onto the field. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ tournamentId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { tournamentId } = await params;
    const tournament = await TournamentService.get(tournamentId);
    await TeamService.requireLeader(tournament.teamId, profile);

    const result = await TournamentService.enrollTeam(tournamentId);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err, "tournaments/enroll");
  }
}
