"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { LAUNCH_PRODUCT } from "@/lib/launch";
import { PRODUCTS } from "@/lib/constants";
import type { ProductPricing } from "@/lib/launch";

export function LaunchBanner() {
  const { status } = useSession();
  const [pricing, setPricing] = useState<ProductPricing | null>(null);

  useEffect(() => {
    if (status !== "unauthenticated") return;

    fetch(`/api/pricing?product=${LAUNCH_PRODUCT}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.isLaunch) setPricing(data as ProductPricing);
      })
      .catch(() => {});
  }, [status]);

  if (status !== "unauthenticated" || !pricing?.isLaunch) return null;

  const product = PRODUCTS[LAUNCH_PRODUCT];

  return (
    <div className="brand-panel border-b border-white/10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-[12px] sm:text-[13px]">
        <span className="font-semibold">{product.name} launch</span>
        <span className="text-paper/70">—</span>
        <span>
          <strong className="text-paper">{pricing.displayPrice}</strong>
          {pricing.compareAtPrice && (
            <span className="ml-1.5 text-paper/45 line-through">
              {pricing.compareAtPrice}
            </span>
          )}
        </span>
        <span className="text-paper/70">·</span>
        <span className="text-paper/80">
          <strong className="text-paper">{pricing.spotsLeft}</strong> of{" "}
          {pricing.spotsTotal} spots left
        </span>
        <Link
          href={`/checkout?product=${LAUNCH_PRODUCT}&auto=1`}
          className="ml-1 font-semibold underline underline-offset-2 hover:text-paper/90"
        >
          Claim yours →
        </Link>
      </div>
    </div>
  );
}
