import { NextResponse } from "next/server";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { TeamService } from "@/server/services/TeamService";
import { firebaseAdmin } from "@/server/firebaseAdmin";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";
import { apiErrorResponse } from "@/lib/dbErrors";
import { HttpError } from "@/server/httpError";

const userService = new UserService(new DynamoUserRepository());

export async function POST(req: Request) {
  // Rate limiting
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(`register:${ip}`, RATE_LIMITS.REGISTER);

  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      {
        status: 429,
        headers: {
          'X-RateLimit-Limit': rateLimit.limit.toString(),
          'X-RateLimit-Remaining': rateLimit.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimit.reset).toISOString(),
        },
      }
    );
  }

  const token = req.headers.get("Authorization")?.split("Bearer ")[1];
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const decoded = await firebaseAdmin.auth().verifyIdToken(token);
    if (!decoded.email_verified) {
      return NextResponse.json(
        { error: "Please verify your email before continuing." },
        { status: 403 },
      );
    }
    const { email, profileData, inviteCode } = await req.json();
    const username = await userService.register(decoded.uid, email, profileData);

    let team: { teamId: string; name: string } | null = null;
    if (typeof inviteCode === "string" && inviteCode.trim()) {
      const profile = await userService.getUser(decoded.uid);
      if (profile) {
        try {
          const joined = await TeamService.joinByInviteCode(profile, inviteCode);
          team = { teamId: joined.team.teamId, name: joined.team.name };
        } catch {
          /* Account is created; they can still open the invite link. */
        }
      }
    }

    if (process.env.NODE_ENV === 'development') {
      console.log("[register] success", { uid: decoded.uid, username, teamId: team?.teamId });
    }

    return NextResponse.json({ success: true, username, team });
  } catch (err: unknown) {
    console.error("[register] error:", err);
    if (err instanceof HttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const { message, status } = apiErrorResponse(err, "Registration failed");
    return NextResponse.json({ error: message }, { status });
  }
}