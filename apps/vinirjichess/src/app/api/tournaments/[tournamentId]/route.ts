import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";
import { TournamentService } from "@/server/services/TournamentService";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rateLimit";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ tournamentId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const limited = checkRateLimit(`tournament:${profile.uid}`, RATE_LIMITS.TOURNAMENT_GET);
    if (!limited.success) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    const { tournamentId } = await params;
    const lite = new URL(req.url).searchParams.get("lite") === "1";

    let tournament = await TournamentService.getForViewer(tournamentId, profile);
    if (tournament.status === "open" || tournament.status === "in_progress") {
      try {
        tournament = await TournamentService.maybeAdvance(tournamentId);
      } catch (err) {
        console.error("[tournament] maybeAdvance on get", tournamentId, err);
      }
    }
    const { players, pairings, standings } = await TournamentService.boardState(tournamentId);

    const [team, isLeader, members] = await Promise.all([
      TeamService.get(tournament.teamId),
      TeamService.isLeader(tournament.teamId, profile),
      lite ? Promise.resolve(null) : TeamService.listMembersPublic(tournament.teamId),
    ]);

    const myEntry = players.find((p) => p.userId === profile.uid) ?? null;

    return NextResponse.json({
      tournament,
      team: {
        teamId: team.teamId,
        name: team.name,
        leaderId: team.leaderId,
        ...(members ? { memberCount: members.length } : {}),
      },
      players,
      ...(members
        ? {
            playerMeta: Object.fromEntries(
              members.map((member) => [
                member.userId,
                {
                  username: member.username,
                  name: member.name,
                  photoURL: member.photoURL,
                  isBot: member.isBot,
                },
              ]),
            ),
          }
        : {}),
      pairings,
      standings,
      myEntry,
      isLeader,
    });
  } catch (err) {
    return handleRouteError(err, "tournaments/get");
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ tournamentId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { tournamentId } = await params;
    const tournament = await TournamentService.get(tournamentId);
    await TeamService.requireLeader(tournament.teamId, profile);

    const body = await req.json().catch(() => ({}));
    const updated = await TournamentService.update(tournamentId, body);
    return NextResponse.json({ tournament: updated });
  } catch (err) {
    return handleRouteError(err, "tournaments/update");
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ tournamentId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { tournamentId } = await params;
    await TournamentService.delete(tournamentId, profile);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleRouteError(err, "tournaments/delete");
  }
}
