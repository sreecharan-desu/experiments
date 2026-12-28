import { NextResponse } from "next/server";
import { authRequiredResponse, getSessionEmail } from "@/lib/auth-session";
import { createDevPurchase } from "@/lib/dev-purchase";
import { isDevMode } from "@/lib/env";
import { PRODUCTS, type ProductSlug } from "@/lib/constants";

export async function POST(request: Request) {
  if (!isDevMode()) {
    return NextResponse.json(
      { error: "Dev mode is disabled" },
      { status: 403 }
    );
  }

  try {
    const email = await getSessionEmail();
    if (!email) return authRequiredResponse();

    const body = await request.json();
    const { productSlug } = body as {
      email?: string;
      productSlug: ProductSlug;
    };

    if (!productSlug || !PRODUCTS[productSlug]) {
      return NextResponse.json({ error: "Invalid product" }, { status: 400 });
    }

    const paymentId = await createDevPurchase(email, productSlug);

    return NextResponse.json({ success: true, paymentId });
  } catch (error) {
    console.error("Dev purchase error:", error);
    const message =
      error instanceof Error ? error.message : "Dev purchase failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
