import { NextResponse } from "next/server";
import { authRequiredResponse, getSessionEmail } from "@/lib/auth-session";
import { getLatestPurchaseByEmailAndProduct } from "@/lib/db";
import { getProductSuccessPath } from "@/lib/product-access";
import type { ProductSlug } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const email = await getSessionEmail();
    if (!email) return authRequiredResponse();

    const body = await request.json();
    const { productSlug } = body as {
      email?: string;
      productSlug?: ProductSlug;
    };

    if (!productSlug) {
      return NextResponse.json(
        { error: "Email and product required" },
        { status: 400 }
      );
    }

    const purchase = await getLatestPurchaseByEmailAndProduct(email, productSlug);

    if (!purchase) {
      return NextResponse.json({ found: false });
    }

    const accessPath = getProductSuccessPath(
      productSlug,
      purchase.razorpay_payment_id
    );

    return NextResponse.json({
      found: true,
      paymentId: purchase.razorpay_payment_id,
      libraryUrl: accessPath,
      accessUrl: accessPath,
    });
  } catch (error) {
    console.error("Purchase lookup error:", error);
    return NextResponse.json(
      { error: "Lookup failed" },
      { status: 500 }
    );
  }
}
