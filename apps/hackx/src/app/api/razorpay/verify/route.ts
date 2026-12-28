import { NextResponse } from "next/server";
import { logError, logInfo } from "@/lib/log";
import { grantPurchaseFromOrder } from "@/lib/purchases";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { verifyPaymentSignature } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "verify"), 20)) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Wait a minute." }, { status: 429 });
  }
  const body = (await request.json()) as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };

  if (!body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) {
    return NextResponse.json({ ok: false, error: "Missing payment fields." }, { status: 400 });
  }

  const ok = verifyPaymentSignature({
    orderId: body.razorpay_order_id,
    paymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
  });

  if (!ok) {
    logError("checkout.verify", new Error("Invalid payment signature"));
    return NextResponse.json({ ok: false, error: "Invalid payment signature." }, { status: 400 });
  }

  try {
    await grantPurchaseFromOrder(body.razorpay_order_id, body.razorpay_payment_id);
  } catch (error) {
    logError("checkout.verify.grant", error);
    return NextResponse.json(
      { ok: false, error: "Payment verified, but we couldn't open access yet. Refresh or write to us." },
      { status: 500 },
    );
  }

  logInfo("checkout.verify.ok", { orderId: body.razorpay_order_id });

  return NextResponse.json({
    ok: true,
    paymentId: body.razorpay_payment_id,
    orderId: body.razorpay_order_id,
  });
}
