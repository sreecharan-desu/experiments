import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";
import { TournamentService } from "@/server/services/TournamentService";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    await TeamService.requireMember(teamId, profile.uid);

    const tournaments = await TournamentService.listForTeam(teamId);
    return NextResponse.json({ tournaments });
  } catch (err) {
    return handleRouteError(err, "teams/tournaments/list");
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    await TeamService.requireLeader(teamId, profile);

    const body = await req.json();
    const tournament = await TournamentService.create(profile, teamId, body);
    return NextResponse.json({ tournament }, { status: 201 });
  } catch (err) {
    return handleRouteError(err, "teams/tournaments/create");
  }
}
