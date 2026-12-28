import { NextResponse } from "next/server";
import { logError, logInfo } from "@/lib/log";
import { grantPurchaseFromOrder, markPurchaseRefunded } from "@/lib/purchases";
import { verifyWebhookSignature } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

function orderIdFromPayload(payload: Record<string, unknown>) {
  const payment = (payload.payload as Record<string, unknown> | undefined)?.payment as
    | { entity?: { order_id?: string } }
    | undefined;
  if (typeof payment?.entity?.order_id === "string") return payment.entity.order_id;
  const order = (payload.payload as Record<string, unknown> | undefined)?.order as
    | { entity?: { id?: string } }
    | undefined;
  if (typeof order?.entity?.id === "string") return order.entity.id;
  return "";
}

function paymentIdFromPayload(payload: Record<string, unknown>) {
  const payment = (payload.payload as Record<string, unknown> | undefined)?.payment as
    | { entity?: { id?: string } }
    | undefined;
  if (typeof payment?.entity?.id === "string") return payment.entity.id;
  const refund = (payload.payload as Record<string, unknown> | undefined)?.refund as
    | { entity?: { payment_id?: string } }
    | undefined;
  return typeof refund?.entity?.payment_id === "string" ? refund.entity.payment_id : null;
}

function refundIdFromPayload(payload: Record<string, unknown>) {
  const refund = (payload.payload as Record<string, unknown> | undefined)?.refund as
    | { entity?: { id?: string } }
    | undefined;
  return typeof refund?.entity?.id === "string" ? refund.entity.id : null;
}

export async function POST(request: Request) {
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const raw = await request.text();

  if (!verifyWebhookSignature(raw, signature)) {
    logError("checkout.webhook", new Error("Invalid webhook signature"), { hasSignature: Boolean(signature) });
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    const payload = JSON.parse(raw) as Record<string, unknown>;
    const event = typeof payload.event === "string" ? payload.event : "";
    if (event === "payment.captured" || event === "order.paid") {
      const orderId = orderIdFromPayload(payload);
      if (orderId) {
        await grantPurchaseFromOrder(orderId, paymentIdFromPayload(payload));
      }
    }
    if (event === "refund.created" || event === "refund.processed" || event === "payment.refunded") {
      const paymentId = paymentIdFromPayload(payload);
      const orderId = orderIdFromPayload(payload) || null;
      if (paymentId || orderId) {
        await markPurchaseRefunded({
          paymentId,
          orderId,
          refundId: refundIdFromPayload(payload),
        });
      }
    }
    logInfo("checkout.webhook.ok", { event });
  } catch (error) {
    logError("checkout.webhook.grant", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
