import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";
import { TournamentService } from "@/server/services/TournamentService";
import { isPendingMember } from "@/server/types/Team";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;

    // Non-members get a 404 rather than a 403: a private team should not
    // confirm its own existence. Pending joiners get a waiting payload.
    const membership = await TeamService.loadMembership(teamId, profile.uid);
    const team = await TeamService.get(teamId);
    const isLeader =
      team.leaderId === profile.uid || (profile.role ?? "student") === "admin";

    if (isPendingMember(membership)) {
      return NextResponse.json({
        pending: true,
        team: {
          teamId: team.teamId,
          name: team.name,
          description: team.description,
          leaderId: team.leaderId,
          leaderUsername: team.leaderUsername,
          createdAt: team.createdAt,
        },
        members: [],
        pendingMembers: [],
        tournaments: [],
        isLeader: false,
      });
    }

    const [members, tournaments, pendingMembers] = await Promise.all([
      TeamService.listMembersPublic(teamId),
      TournamentService.listForTeam(teamId),
      isLeader ? TeamService.listPendingMembersPublic(teamId) : Promise.resolve([]),
    ]);

    return NextResponse.json({
      pending: false,
      team: {
        ...team,
        // The invite code is the key to the team, so only the leader sees it.
        inviteCode: isLeader ? team.inviteCode : undefined,
      },
      members,
      pendingMembers,
      tournaments,
      isLeader,
    });
  } catch (err) {
    return handleRouteError(err, "teams/get");
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    await TeamService.delete(teamId, profile);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleRouteError(err, "teams/delete");
  }
}
