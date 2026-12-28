import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamPlayRequestService } from "@/server/services/TeamPlayRequestService";

/** Boards across the caller's teams where they still have an open seat. */
export async function GET(req: Request) {
  try {
    const profile = await requireProfile(req);
    const games = await TeamPlayRequestService.listMyLiveGames(profile);
    return NextResponse.json({ games });
  } catch (err) {
    return handleRouteError(err, "me/live-games");
  }
}
