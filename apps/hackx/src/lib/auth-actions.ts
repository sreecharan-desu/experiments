"use server";

import { signIn, signOut } from "@/auth";
import { SIGNED_IN_HOME } from "@/lib/paths";

function safePath(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return SIGNED_IN_HOME;
  return value;
}

export async function signInWithGoogle(formData?: FormData) {
  await signIn("google", { redirectTo: safePath(formData?.get("redirectTo") ?? SIGNED_IN_HOME) });
}

export async function signInWithGitHub(formData?: FormData) {
  await signIn("github", { redirectTo: safePath(formData?.get("redirectTo") ?? SIGNED_IN_HOME) });
}

export async function signOutNow() {
  await signOut({ redirectTo: "/" });
}
