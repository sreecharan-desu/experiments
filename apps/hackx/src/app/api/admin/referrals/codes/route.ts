import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import {
  createReferralCode,
  listReferralCodes,
  regenerateReferralCode,
  setReferralCodeActive,
} from "@/lib/referrals";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(error: unknown, scope: string) {
  const message = error instanceof Error ? error.message : "Could not save.";
  if (
    message.startsWith("Enter") ||
    message.startsWith("Use 6") ||
    message.startsWith("That referral") ||
    message.startsWith("Referral code")
  ) {
    return NextResponse.json({ error: message }, { status: 400 });
  }
  logError(scope, error);
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return NextResponse.json({ codes: await listReferralCodes(q) });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as { email?: string; code?: string; note?: string };
    const code = await createReferralCode({
      email: body.email ?? "",
      code: body.code,
      note: body.note,
    });
    return NextResponse.json({ ok: true, code, codes: await listReferralCodes() });
  } catch (error) {
    return fail(error, "admin.referrals.codes.add");
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as { code?: string; active?: boolean; regenerate?: boolean };
    const code = body.code ?? "";
    if (body.regenerate) {
      const next = await regenerateReferralCode(code);
      return NextResponse.json({ ok: true, code: next, codes: await listReferralCodes() });
    }
    if (typeof body.active === "boolean") {
      const next = await setReferralCodeActive(code, body.active);
      return NextResponse.json({ ok: true, code: next, codes: await listReferralCodes() });
    }
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  } catch (error) {
    return fail(error, "admin.referrals.codes.patch");
  }
}
