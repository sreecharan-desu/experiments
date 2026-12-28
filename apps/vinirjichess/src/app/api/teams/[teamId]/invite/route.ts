import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";

/** Rotating the code revokes every link the leader has already handed out. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    const inviteCode = await TeamService.rotateInviteCode(teamId, profile);
    return NextResponse.json({ inviteCode });
  } catch (err) {
    return handleRouteError(err, "teams/rotate-invite");
  }
}
