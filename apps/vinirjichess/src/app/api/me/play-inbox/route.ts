import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamPlayRequestService } from "@/server/services/TeamPlayRequestService";

/** Incoming + outgoing pending challenges across every team the caller is in. */
export async function GET(req: Request) {
  try {
    const profile = await requireProfile(req);
    const inbox = await TeamPlayRequestService.listMyInbox(profile);
    return NextResponse.json(inbox);
  } catch (err) {
    return handleRouteError(err, "me/play-inbox");
  }
}
