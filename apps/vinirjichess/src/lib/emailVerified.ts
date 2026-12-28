import type { User } from "firebase/auth";

import { safeNextPath } from "@/lib/safeNext";
import { pendingInvitePath } from "@/lib/pendingInvite";

/** New email/password accounts must confirm before finishing signup. */
export function needsEmailVerification(user: User | null): boolean {
  if (!user) return false;
  return !user.emailVerified;
}

/** Incomplete signup: signed in, not verified, and no profile yet. */
export function isPendingSignupVerification(
  user: User | null,
  profile: unknown,
): boolean {
  return Boolean(user && !user.emailVerified && !profile);
}

export function verificationContinueUrl() {
  if (typeof window === "undefined") return undefined;
  const next =
    safeNextPath(new URLSearchParams(window.location.search).get("next")) ??
    pendingInvitePath();
  const url = new URL("/login", window.location.origin);
  if (next) url.searchParams.set("next", next);
  return url.toString();
}
