import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamPlayRequestService } from "@/server/services/TeamPlayRequestService";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ teamId: string; requestId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId, requestId } = await params;
    const result = await TeamPlayRequestService.decline(teamId, requestId, profile);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err, "teams/play-requests/decline");
  }
}
