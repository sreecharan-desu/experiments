import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logError } from "@/lib/log";
import { refundPurchase, setPurchaseAccess } from "@/lib/purchases";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;

  const body = (await request.json()) as { purchaseId?: string; revokeAccess?: boolean; keepAccess?: boolean };
  const purchaseId = body.purchaseId?.trim() ?? "";
  if (!purchaseId) {
    return NextResponse.json({ error: "Missing purchase." }, { status: 400 });
  }

  try {
    if (typeof body.keepAccess === "boolean") {
      const result = await setPurchaseAccess(purchaseId, body.keepAccess);
      return NextResponse.json({ ok: true, ...result });
    }
    const result = await refundPurchase(purchaseId, admin.email, {
      revokeAccess: body.revokeAccess !== false,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Refund failed.";
    if (
      message === "Purchase not found." ||
      message === "Already refunded." ||
      message.startsWith("Refund this") ||
      message.startsWith("The payment")
    ) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("admin.refund", error, { purchaseId });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
