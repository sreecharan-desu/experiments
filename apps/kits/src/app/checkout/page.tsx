import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/auth";
import { PRODUCTS, SITE_NAME, SITE_URL, type ProductSlug } from "@/lib/constants";
import { getProductPricing } from "@/lib/launch";
import { getCheckoutLoginPath } from "@/lib/product-access";
import CheckoutClient from "./checkout-client";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const pricing = await getProductPricing("builder-os-v1");
  const title = `Checkout — Builder OS ${pricing.displayPrice}`;
  const description = pricing.isLaunch
    ? `Secure checkout · ${pricing.spotsLeft} launch spots left · one-time ${pricing.displayPrice}`
    : `Secure checkout · one-time ${pricing.displayPrice} · lifetime library access`;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      url: `${SITE_URL}/checkout?product=builder-os-v1`,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · ${SITE_NAME}`,
      description,
    },
  };
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; auto?: string }>;
}) {
  const params = await searchParams;
  const productSlug = (
    params.product && params.product in PRODUCTS
      ? params.product
      : "builder-os-v1"
  ) as ProductSlug;
  const session = await auth();

  if (!session?.user?.email) {
    redirect(getCheckoutLoginPath(productSlug, params.auto === "1"));
  }

  const defaultPricing = await getProductPricing(productSlug);

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-neutral-500">
          Loading checkout…
        </div>
      }
    >
      <CheckoutClient defaultPricing={defaultPricing} />
    </Suspense>
  );
}
