import { NextResponse } from "next/server";
import { PRODUCTS, type ProductSlug } from "@/lib/constants";
import { getProductPricing } from "@/lib/launch";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get("product") ?? "builder-os-v1") as ProductSlug;

  if (!PRODUCTS[slug]) {
    return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  }

  return NextResponse.json(await getProductPricing(slug));
}
