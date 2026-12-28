import { NextResponse } from "next/server";
import { authRequiredResponse, getSessionEmail } from "@/lib/auth-session";
import { createRazorpayOrder, getRazorpayKeyId } from "@/lib/razorpay";
import { getCheckoutQuote } from "@/lib/currency";
import { getUsdToInrRate } from "@/lib/fx";
import { resolveCheckoutCurrency } from "@/lib/geo";
import { isDevMode } from "@/lib/env";
import { PRODUCTS, type ProductSlug } from "@/lib/constants";
import { getProductPricing } from "@/lib/launch";

export async function POST(request: Request) {
  try {
    const email = await getSessionEmail();
    if (!email) return authRequiredResponse();

    const body = await request.json();
    const { productSlug } = body as {
      productSlug: ProductSlug;
      email?: string;
    };

    if (!productSlug || !PRODUCTS[productSlug]) {
      return NextResponse.json(
        { error: "Invalid product" },
        { status: 400 }
      );
    }

    const currency = resolveCheckoutCurrency(request.headers);
    const inrRate = currency === "INR" ? await getUsdToInrRate() : undefined;
    const pricing = await getProductPricing(productSlug);
    const quote = getCheckoutQuote(pricing, currency, inrRate);

    if (isDevMode()) {
      return NextResponse.json({
        devMode: true,
        amount: quote.amount,
        currency: quote.currency,
        pricing,
        quote,
      });
    }

    const order = await createRazorpayOrder(productSlug, currency);

    return NextResponse.json({
      devMode: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: getRazorpayKeyId(),
      pricing,
      quote,
    });
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create order",
      },
      { status: 500 }
    );
  }
}
