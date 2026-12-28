import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";

/** A leader removes anyone; a member uses this to leave the team themselves. */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ teamId: string; userId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId, userId } = await params;
    const member = await TeamService.removeMember(teamId, profile, userId);
    return NextResponse.json({ removed: member });
  } catch (err) {
    return handleRouteError(err, "teams/remove-member");
  }
}
