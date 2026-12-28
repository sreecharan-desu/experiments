import { NextResponse } from "next/server";
import { addAdmin, listAdmins, removeAdmin, requireAdmin } from "@/lib/admin";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  return NextResponse.json({ admins: await listAdmins() });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;

  const body = (await request.json()) as { email?: string };
  const email = body.email?.trim() ?? "";
  if (!email) {
    return NextResponse.json({ error: "Enter an email." }, { status: 400 });
  }

  try {
    await addAdmin(email, admin.email);
    return NextResponse.json({ ok: true, admins: await listAdmins() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add admin.";
    if (message === "Enter a valid email." || message === "That email is already an admin.") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("admin.admins.add", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;

  const body = (await request.json()) as { email?: string };
  const email = body.email?.trim() ?? "";
  if (!email) {
    return NextResponse.json({ error: "Missing email." }, { status: 400 });
  }

  try {
    await removeAdmin(email, admin.email);
    return NextResponse.json({ ok: true, admins: await listAdmins() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not remove admin.";
    if (
      message === "You cannot remove yourself." ||
      message === "That admin is set in ADMIN_EMAILS and cannot be removed here."
    ) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("admin.admins.remove", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
