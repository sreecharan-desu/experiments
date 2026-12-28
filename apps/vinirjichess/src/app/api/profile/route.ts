import { NextResponse } from "next/server";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { apiErrorResponse } from "@/lib/dbErrors";
import { handleRouteError, requireProfile } from "@/server/auth";
import { isDemoNoAuth } from "@/lib/demoMode";

const userService = new UserService(new DynamoUserRepository());

export async function GET(req: Request) {
  try {
    const profile = await requireProfile(req);
    if (!isDemoNoAuth()) {
      void userService.touchLastActive(profile.uid).catch(() => undefined);
    }
    return NextResponse.json({ profile });
  } catch (err: unknown) {
    console.error("[profile] error:", err);
    const handled = handleRouteError(err, "profile");
    if (handled.status !== 500) return handled;
    const { message, status } = apiErrorResponse(err, "Could not load profile");
    return NextResponse.json({ error: message }, { status });
  }
}
