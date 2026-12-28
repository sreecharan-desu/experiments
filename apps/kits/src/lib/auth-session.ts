import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function getSessionEmail(): Promise<string | null> {
  const session = await auth();
  return session?.user?.email ?? null;
}

export function authRequiredResponse() {
  return NextResponse.json(
    { error: "Sign in required to continue." },
    { status: 401 }
  );
}
