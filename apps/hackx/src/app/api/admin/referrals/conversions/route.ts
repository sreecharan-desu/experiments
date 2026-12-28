import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { listReferralConversions, reverseReferralConversion } from "@/lib/referrals";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return NextResponse.json({ conversions: await listReferralConversions(q) });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as { id?: string };
    const conversion = await reverseReferralConversion(body.id ?? "");
    return NextResponse.json({ ok: true, conversion, conversions: await listReferralConversions() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reverse.";
    if (message === "Conversion not found." || message === "Already reversed.") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("admin.referrals.reverse", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
