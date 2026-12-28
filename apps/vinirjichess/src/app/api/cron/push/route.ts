import { NextResponse } from "next/server";
import { handleRouteError, HttpError } from "@/server/auth";
import { PushService } from "@/server/services/PushService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorizeCron(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const query = new URL(req.url).searchParams.get("secret")?.trim() ?? "";

  if (secret) {
    if (bearer === secret || query === secret) return;
    throw new HttpError("Unauthorized", 401);
  }

  // Local Dynamo only — never an open cron against production AWS.
  if (process.env.DDB_ENDPOINT) return;
  throw new HttpError("Cron is not configured", 401);
}

async function run(req: Request) {
  authorizeCron(req);
  const result = await PushService.tick();
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(req: Request) {
  try {
    return await run(req);
  } catch (err) {
    return handleRouteError(err, "cron/push");
  }
}

export async function POST(req: Request) {
  try {
    return await run(req);
  } catch (err) {
    return handleRouteError(err, "cron/push");
  }
}
