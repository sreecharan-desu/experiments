import { NextResponse } from "next/server";
import { generateApiKey } from "@/lib/apikey";

export const runtime = "nodejs";

// Session is enforced by middleware, so reaching here means the user is authed.
export async function POST() {
  try {
    const key = generateApiKey();
    return NextResponse.json({ key, createdAt: new Date().toISOString() });
  } catch (err) {
    console.error("[keys/generate]", err);
    return NextResponse.json(
      { error: "Key service not configured (API_KEY_SECRET)." },
      { status: 500 }
    );
  }
}
