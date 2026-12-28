import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { adjustCredit, creditBalance, listCreditLedger } from "@/lib/referrals";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const email = new URL(request.url).searchParams.get("email")?.trim() ?? "";
  if (!email) return NextResponse.json({ error: "Enter an email." }, { status: 400 });
  const [balance, entries] = await Promise.all([creditBalance(email), listCreditLedger(email)]);
  return NextResponse.json({ email: email.toLowerCase(), balance, entries });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as { email?: string; amountInr?: number; note?: string };
    const result = await adjustCredit({
      email: body.email ?? "",
      amountInr: body.amountInr,
      note: body.note ?? "",
      adminEmail: admin.email,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not adjust.";
    if (
      message.startsWith("Enter") ||
      message.startsWith("Adjustment") ||
      message.startsWith("Add a short")
    ) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("admin.referrals.credits", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
