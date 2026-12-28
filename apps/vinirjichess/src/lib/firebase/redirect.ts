"use client";

import { isDemoNoAuth } from "@/lib/demoMode";

/** Google redirect result — no-op in demo / embed mode. */
export async function resolveRedirectResult(): Promise<unknown> {
  if (isDemoNoAuth()) return null;
  try {
    const { getRedirectResult } = await import("firebase/auth");
    const { auth } = await import("@/lib/firebase/config");
    if (!auth) return null;
    return await getRedirectResult(auth);
  } catch {
    return null;
  }
}
