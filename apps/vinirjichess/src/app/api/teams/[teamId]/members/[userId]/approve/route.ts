import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";

/** Coach accepts a join request. The person can then enter team tournaments. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ teamId: string; userId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId, userId } = await params;
    const result = await TeamService.approveMember(teamId, profile, userId);
    return NextResponse.json({
      member: result.member,
      alreadyApproved: result.alreadyApproved,
    });
  } catch (err) {
    return handleRouteError(err, "teams/approve-member");
  }
}
