import { NextResponse } from "next/server";
import { handleRouteError, requireProfile, requireRole } from "@/server/auth";
import { TeamService } from "@/server/services/TeamService";

/** Every team the caller belongs to. There is no public directory of teams. */
export async function GET(req: Request) {
  try {
    const profile = await requireProfile(req);
    const teams = await TeamService.listForUser(profile.uid);
    return NextResponse.json({
      teams,
      canCreate: (profile.role ?? "student") !== "student",
    });
  } catch (err) {
    return handleRouteError(err, "teams/list");
  }
}

export async function POST(req: Request) {
  try {
    const leader = await requireRole(req, "coach");
    const body = await req.json();
    const team = await TeamService.create(leader, body);
    return NextResponse.json({ team }, { status: 201 });
  } catch (err) {
    return handleRouteError(err, "teams/create");
  }
}
