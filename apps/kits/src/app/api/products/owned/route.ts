import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getOwnedProductsForEmail } from "@/lib/product-ownership";
import type { ProductSlug } from "@/lib/constants";

export const runtime = "nodejs";

export async function GET() {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return NextResponse.json({ slugs: [] as ProductSlug[], purchases: [] });
  }

  try {
    const purchases = await getOwnedProductsForEmail(email);
    return NextResponse.json({
      slugs: purchases.map((p) => p.productSlug),
      purchases,
    });
  } catch (error) {
    console.error("[products/owned] lookup failed:", error);
    return NextResponse.json(
      { slugs: [] as ProductSlug[], purchases: [] },
      { status: 500 }
    );
  }
}
