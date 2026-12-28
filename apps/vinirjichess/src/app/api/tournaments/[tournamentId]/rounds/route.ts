import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";
import { TournamentService } from "@/server/services/TournamentService";

/** Swiss pairing of 400 players plus Dynamo writes can exceed the default. */
export const maxDuration = 120;

/** Pairs the next Swiss round, or closes the event when asked to finish. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ tournamentId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { tournamentId } = await params;

    const tournament = await TournamentService.get(tournamentId);
    await TeamService.requireLeader(tournament.teamId, profile);

    const body = await req.json().catch(() => ({}));

    if (body?.action === "finish") {
      const standings = await TournamentService.finish(tournamentId);
      return NextResponse.json({ standings });
    }

    if (body?.action === "cancel") {
      const tournament = await TournamentService.cancel(tournamentId);
      return NextResponse.json({ tournament });
    }

    const pairings = await TournamentService.pairNextRound(tournamentId);
    return NextResponse.json({ pairings }, { status: 201 });
  } catch (err) {
    return handleRouteError(err, "tournaments/rounds");
  }
}
