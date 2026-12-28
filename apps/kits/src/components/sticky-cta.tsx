"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

type StickyCtaProps = {
  href: string;
  label: string;
  displayPrice: string;
  compareAtPrice?: string | null;
  spotsLeft?: number;
};

export function StickyCta({
  href,
  label,
  displayPrice,
  compareAtPrice,
  spotsLeft,
}: StickyCtaProps) {
  return (
    <div className="sticky-cta-bar sm:hidden">
      <div className="sticky-cta-inner">
        <div className="sticky-cta-copy">
          <div className="sticky-cta-prices">
            <span className="sticky-cta-price">{displayPrice}</span>
            {compareAtPrice && (
              <span className="sticky-cta-compare">{compareAtPrice}</span>
            )}
          </div>
          {spotsLeft !== undefined && spotsLeft > 0 && (
            <p className="sticky-cta-spots">{spotsLeft} launch spots left</p>
          )}
        </div>
        <Link href={href} className="btn-primary btn-md sticky-cta-btn">
          {label}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
