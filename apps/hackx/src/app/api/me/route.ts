import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { accessibleCourseIds } from "@/lib/entitlements";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) {
    return NextResponse.json(
      { email: null, name: null, image: null, admin: false, courses: [] },
      { headers },
    );
  }
  const [admin, courses] = await Promise.all([isAdmin(email), accessibleCourseIds(email)]);
  return NextResponse.json(
    {
      email,
      name: session?.user?.name ?? null,
      image: session?.user?.image ?? null,
      admin,
      courses,
    },
    { headers },
  );
}
