import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getPurchaseByPaymentId,
  getLatestPurchaseByEmailAndProduct,
} from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const paymentId = searchParams.get("payment_id");

  const session = await auth();
  const email = session?.user?.email?.toLowerCase() ?? null;

  // Access by payment id must belong to the signed-in account. Without this
  // ownership check a stored/leaked/shared payment id would unlock the resume
  // for anyone who knows it.
  if (paymentId) {
    const purchase = await getPurchaseByPaymentId(paymentId);
    const owns =
      !!purchase &&
      purchase.product_slug === "resume-builder" &&
      !!email &&
      purchase.email.toLowerCase() === email;
    return NextResponse.json({
      access: owns,
      paymentId: owns ? paymentId : null,
    });
  }

  if (email) {
    const purchase = await getLatestPurchaseByEmailAndProduct(
      email,
      "resume-builder"
    );
    if (purchase) {
      return NextResponse.json({
        access: true,
        paymentId: purchase.razorpay_payment_id,
      });
    }
  }

  return NextResponse.json({ access: false, paymentId: null });
}
