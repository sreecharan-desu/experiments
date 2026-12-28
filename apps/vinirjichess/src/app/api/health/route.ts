import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Cheap probe for `npm run up` — must not compile the home page. */
export function GET() {
  return NextResponse.json({ ok: true });
}
