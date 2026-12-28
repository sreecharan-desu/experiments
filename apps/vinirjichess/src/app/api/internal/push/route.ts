import { NextResponse } from "next/server";
import { handleRouteError, HttpError } from "@/server/auth";
import { PushService } from "@/server/services/PushService";
import type { LiveResult } from "@/lib/pushCopy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function authorize(req: Request) {
  const secret = process.env.CRON_SECRET?.trim() || process.env.WS_INTERNAL_SECRET?.trim();
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (secret) {
    if (bearer === secret) return;
    throw new HttpError("Unauthorized", 401);
  }
  if (process.env.DDB_ENDPOINT) return;
  throw new HttpError("Push bridge is not configured", 401);
}

type Seat = { uid?: string; isBot?: boolean };

/**
 * Live-server → Next.js. The websocket host cannot import Dynamo helpers, so
 * game events are posted here and sent as web push.
 */
export async function POST(req: Request) {
  try {
    authorize(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const event = String(body.event ?? "");

    if (event === "game-over") {
      const result = String(body.result ?? "");
      if (result !== "white" && result !== "black" && result !== "draw") {
        throw new HttpError("Invalid game result.", 400);
      }
      await PushService.notifyGameOver({
        gameId: String(body.gameId ?? ""),
        result: result as LiveResult,
        reason: String(body.reason ?? ""),
        white: (body.white ?? {}) as Seat,
        black: (body.black ?? {}) as Seat,
      });
      return NextResponse.json({ ok: true });
    }

    if (event === "opponent-left") {
      await PushService.notifyOpponentLeft({
        gameId: String(body.gameId ?? ""),
        goneUsername: String(body.goneUsername ?? "Your opponent"),
        toUserId: String(body.toUserId ?? ""),
      });
      return NextResponse.json({ ok: true });
    }

    if (event === "draw-offer") {
      await PushService.notifyDrawOffer({
        gameId: String(body.gameId ?? ""),
        fromUsername: String(body.fromUsername ?? "Your opponent"),
        toUserId: String(body.toUserId ?? ""),
      });
      return NextResponse.json({ ok: true });
    }

    if (event === "draw-declined") {
      await PushService.notifyDrawDeclined({
        gameId: String(body.gameId ?? ""),
        byUsername: String(body.byUsername ?? "Your opponent"),
        toUserId: String(body.toUserId ?? ""),
      });
      return NextResponse.json({ ok: true });
    }

    throw new HttpError("Unknown push event.", 400);
  } catch (err) {
    return handleRouteError(err, "internal/push");
  }
}
