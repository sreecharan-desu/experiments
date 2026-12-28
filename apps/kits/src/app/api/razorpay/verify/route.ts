import { NextResponse } from "next/server";
import { authRequiredResponse, getSessionEmail } from "@/lib/auth-session";
import { createPurchase, getPurchaseByPaymentId } from "@/lib/db";
import { fetchRazorpayOrder, verifyRazorpaySignature } from "@/lib/razorpay";
import { PRODUCTS, type ProductSlug } from "@/lib/constants";
import { sendPurchaseReceiptEmail } from "@/lib/mail";

async function sendReceiptIfNew(
  email: string,
  paymentId: string,
  productSlug: ProductSlug
) {
  const product = PRODUCTS[productSlug];
  void sendPurchaseReceiptEmail({
    email,
    paymentId,
    productName: product.name,
    productSlug,
  }).catch((err) => console.error("Receipt email error:", err));
}

export async function POST(request: Request) {
  try {
    const sessionEmail = await getSessionEmail();
    if (!sessionEmail) return authRequiredResponse();

    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      productSlug,
    } = body as {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      email?: string;
      productSlug: ProductSlug;
    };

    const email = sessionEmail;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !productSlug
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (!PRODUCTS[productSlug]) {
      return NextResponse.json({ error: "Invalid product" }, { status: 400 });
    }

    const valid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    // The signature only proves the order was paid. The product comes from the
    // request body, so check it against the order we created; otherwise a
    // payment for the cheaper product could be claimed as the pricier one.
    const order = await fetchRazorpayOrder(razorpay_order_id);
    if (String(order.notes?.product_slug ?? "") !== productSlug) {
      return NextResponse.json(
        { error: "Payment does not match this product" },
        { status: 400 }
      );
    }

    const existing = await getPurchaseByPaymentId(razorpay_payment_id);
    if (!existing) {
      await createPurchase({
        email,
        razorpay_order_id,
        razorpay_payment_id,
        amount: Number(order.amount),
        product_slug: productSlug,
      });
      await sendReceiptIfNew(email, razorpay_payment_id, productSlug);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json(
      { error: "Payment verification failed" },
      { status: 500 }
    );
  }
}
