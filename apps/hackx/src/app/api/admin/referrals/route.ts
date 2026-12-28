import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getReferralSettings, getReferralStats, saveReferralSettings } from "@/lib/referrals";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(error: unknown, scope: string) {
  const message = error instanceof Error ? error.message : "Could not save.";
  if (
    message.startsWith("Reward") ||
    message.startsWith("Referee") ||
    message.startsWith("Referrer") ||
    message.startsWith("Cookie") ||
    message.startsWith("Max") ||
    message.startsWith("Min")
  ) {
    return NextResponse.json({ error: message }, { status: 400 });
  }
  logError(scope, error);
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const [settings, stats] = await Promise.all([getReferralSettings(), getReferralStats()]);
  return NextResponse.json({ settings, stats });
}

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const settings = await saveReferralSettings(body);
    const stats = await getReferralStats();
    return NextResponse.json({ ok: true, settings, stats });
  } catch (error) {
    return fail(error, "admin.referrals.save");
  }
}
