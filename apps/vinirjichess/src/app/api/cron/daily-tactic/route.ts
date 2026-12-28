import { NextResponse } from "next/server";
import { handleRouteError, HttpError } from "@/server/auth";
import { dailyLandingTactic } from "@/server/services/DailyTactic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorizeCron(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const query = new URL(req.url).searchParams.get("secret")?.trim() ?? "";

  if (secret) {
    if (bearer === secret || query === secret) return;
    throw new HttpError("Unauthorized", 401);
  }
  if (process.env.DDB_ENDPOINT) return;
  throw new HttpError("Cron is not configured", 401);
}

async function run(req: Request) {
  authorizeCron(req);
  const tactic = await dailyLandingTactic();
  return NextResponse.json({ ok: true, day: tactic.day, theme: tactic.theme });
}

export async function GET(req: Request) {
  try {
    return await run(req);
  } catch (err) {
    return handleRouteError(err, "cron/daily-tactic");
  }
}

export async function POST(req: Request) {
  try {
    return await run(req);
  } catch (err) {
    return handleRouteError(err, "cron/daily-tactic");
  }
}
