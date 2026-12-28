import { NextResponse } from "next/server";
import { handleRouteError, HttpError, requireUid } from "@/server/auth";
import { firebaseAdmin } from "@/server/firebaseAdmin";
import { PushRepository } from "@/server/repository/PushRepository";
import { isPushConfigured, PushService, vapidPublicKey } from "@/server/services/PushService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const configured = isPushConfigured();
  let subscribed = false;
  const token = req.headers.get("Authorization")?.split("Bearer ")[1];
  if (token) {
    try {
      const decoded = await firebaseAdmin.auth().verifyIdToken(token);
      const subs = await PushRepository.listForUser(decoded.uid);
      subscribed = subs.length > 0;
    } catch {
      subscribed = false;
    }
  }
  return NextResponse.json({
    configured,
    publicKey: configured ? vapidPublicKey() : null,
    subscribed,
  });
}

export async function POST(req: Request) {
  try {
    const uid = await requireUid(req);
    if (!isPushConfigured()) {
      throw new HttpError("Push notifications are not configured on this server.", 503);
    }
    const body = await req.json().catch(() => ({}));
    try {
      await PushService.subscribe(
        uid,
        {
          endpoint: String(body.endpoint ?? ""),
          keys: {
            p256dh: body.keys?.p256dh,
            auth: body.keys?.auth,
          },
        },
        req.headers.get("user-agent") ?? undefined,
      );
    } catch (err) {
      if (err instanceof Error && /not valid/.test(err.message)) {
        throw new HttpError(err.message, 400);
      }
      throw err;
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err, "push/subscribe");
  }
}

export async function DELETE(req: Request) {
  try {
    const uid = await requireUid(req);
    const body = await req.json().catch(() => ({}));
    await PushService.unsubscribe(uid, String(body.endpoint ?? ""));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err, "push/unsubscribe");
  }
}
