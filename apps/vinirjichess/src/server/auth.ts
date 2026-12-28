import { NextResponse } from "next/server";
import { firebaseAdmin } from "./firebaseAdmin";
import { HttpError } from "./httpError";
import { UserService } from "./services/UserService";
import { DynamoUserRepository } from "./repository/DynamoUserRepository";
import type { UserProfile, UserRole } from "./types/User";
import { DEMO_PROFILE, DEMO_TOKEN, DEMO_UID, isDemoNoAuth } from "@/lib/demoMode";

export { HttpError };

const userService = new UserService(new DynamoUserRepository());

type DecodedIdToken = Awaited<ReturnType<ReturnType<typeof firebaseAdmin.auth>["verifyIdToken"]>>;

export async function requireDecodedToken(req: Request): Promise<DecodedIdToken> {
  const token = req.headers.get("Authorization")?.split("Bearer ")[1];
  if (!token) throw new HttpError("Unauthorized", 401);
  if (isDemoNoAuth() && (token === DEMO_TOKEN || token.startsWith("demo:"))) {
    return { uid: DEMO_UID, email: DEMO_PROFILE.email } as DecodedIdToken;
  }
  try {
    const decoded = await firebaseAdmin.auth().verifyIdToken(token);
    return decoded;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError("Invalid token", 401);
  }
}

/** Verifies the Bearer token and returns the Firebase uid. */
export async function requireUid(req: Request): Promise<string> {
  const decoded = await requireDecodedToken(req);
  return decoded.uid;
}

/** Verifies the token and loads the stored profile. */
export async function requireProfile(req: Request): Promise<UserProfile> {
  const uid = await requireUid(req);
  if (isDemoNoAuth() && uid === DEMO_UID) {
    return DEMO_PROFILE as unknown as UserProfile;
  }
  const profile = await userService.getUser(uid);
  if (!profile) throw new HttpError("Profile not found", 404);
  return profile;
}

const RANK: Record<UserRole, number> = { student: 0, coach: 1, admin: 2 };

/** Verifies the token and enforces a minimum role. Legacy rows default to student. */
export async function requireRole(req: Request, minimum: UserRole): Promise<UserProfile> {
  const profile = await requireProfile(req);
  if (RANK[profile.role ?? "student"] < RANK[minimum]) {
    throw new HttpError("You do not have permission to do that.", 403);
  }
  return profile;
}

/** Turns thrown HttpErrors into JSON responses; anything else becomes a 500. */
export function handleRouteError(err: unknown, context: string) {
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error(`[${context}]`, err);
  const message = err instanceof Error ? err.message : "Server error";
  return NextResponse.json({ error: message }, { status: 500 });
}
