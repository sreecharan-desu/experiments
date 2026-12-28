import { NextResponse } from "next/server";
import { handleRouteError, HttpError } from "@/server/auth";
import { TournamentRepository } from "@/server/repository/TournamentRepository";
import { TournamentService } from "@/server/services/TournamentService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

function authorizeTick(req: Request) {
  const secret = process.env.CRON_SECRET?.trim() || process.env.WS_INTERNAL_SECRET?.trim();
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (secret) {
    if (bearer === secret) return;
    throw new HttpError("Unauthorized", 401);
  }

  // Local Dynamo only — never an open tick endpoint against production AWS.
  if (process.env.DDB_ENDPOINT) return;
  throw new HttpError("Tournament tick is not configured", 401);
}

/** Advances open Swiss events: expire ghost boards, pair the next round. */
export async function POST(req: Request) {
  try {
    authorizeTick(req);

    const tournaments = await TournamentRepository.listActive();
    let advanced = 0;
    for (const tournament of tournaments) {
      await TournamentService.maybeAdvance(tournament.tournamentId);
      advanced += 1;
    }

    try {
      const { PushService } = await import("@/server/services/PushService");
      await PushService.notifyTournamentWindows();
    } catch (err) {
      console.error("[push] tournament windows", err);
    }

    return NextResponse.json({ ok: true, advanced });
  } catch (err) {
    return handleRouteError(err, "internal/tournaments/tick");
  }
}
