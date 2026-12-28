import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";

/** Anyone signed in can request to join, provided they hold a working invite code. */
export async function POST(req: Request) {
  try {
    const profile = await requireProfile(req);
    const { inviteCode } = await req.json();
    const result = await TeamService.joinByInviteCode(profile, String(inviteCode ?? ""));

    return NextResponse.json(
      {
        team: { teamId: result.team.teamId, name: result.team.name },
        alreadyMember: result.alreadyMember,
        alreadyPending: result.alreadyPending,
      },
      { status: result.alreadyMember || result.alreadyPending ? 200 : 201 },
    );
  } catch (err) {
    return handleRouteError(err, "teams/join");
  }
}
