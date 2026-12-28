import { NextResponse } from "next/server";
import { loadPublicProfile } from "@/server/services/PublicProfileService";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";
import { handleRouteError } from "@/server/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const ip = getClientIp(req);
    const limited = checkRateLimit(`public-profile:${ip}`, RATE_LIMITS.PUBLIC_PROFILE);
    if (!limited.success) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    const { username } = await params;
    const profile = await loadPublicProfile(decodeURIComponent(username));
    if (!profile) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    return NextResponse.json({ profile });
  } catch (err) {
    return handleRouteError(err, "users/public");
  }
}
