import { NextResponse } from "next/server";
import { handleRouteError } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";

/**
 * Public preview for invite links — enough to recognise the team before sign-in.
 * The invite code itself is the secret; invalid codes return 404.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await params;
    const team = await TeamService.previewByInviteCode(code);
    return NextResponse.json({ team });
  } catch (err) {
    return handleRouteError(err, "teams/invite-preview");
  }
}
