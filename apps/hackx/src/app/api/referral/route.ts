import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getMyReferral } from "@/lib/referrals";
import { logError } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) {
    return NextResponse.json({ enabled: false }, { headers: { "Cache-Control": "private, no-store" } });
  }
  try {
    return NextResponse.json(await getMyReferral(email), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    logError("referral.me", error);
    return NextResponse.json({ enabled: false }, { status: 500 });
  }
}
