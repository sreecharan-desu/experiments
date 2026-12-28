import type { ProductPricing } from "@/lib/launch";

export type CheckoutCurrency = "USD" | "INR";

export const DEFAULT_CHECKOUT_CURRENCY: CheckoutCurrency = "USD";

/** Safety net used only if the live FX lookup fails (see lib/fx.ts). */
export const FALLBACK_USD_TO_INR = 85;

export type CheckoutQuote = {
  currency: CheckoutCurrency;
  /** Smallest currency unit charged by Razorpay: cents for USD, paise for INR. */
  amount: number;
  displayPrice: string;
  compareAtPrice: string | null;
};

/** Convert a "$X" USD display string into "₹Y" using the supplied rate. */
function usdDisplayToInr(usd: string | null, inrRate: number): string | null {
  if (!usd) return null;
  const match = usd.replace(/[,\s]/g, "").match(/([\d.]+)/);
  if (!match) return null;
  const dollars = Number(match[1]);
  if (!Number.isFinite(dollars)) return null;
  return `₹${Math.round(dollars * inrRate)}`;
}

/**
 * Build a checkout quote. INR amounts are derived from the USD source of truth
 * using `inrRate` (a live rate from lib/fx.ts), so prices track the market
 * instead of being frozen at a hardcoded value.
 */
export function getCheckoutQuote(
  pricing: ProductPricing,
  currency: CheckoutCurrency = DEFAULT_CHECKOUT_CURRENCY,
  inrRate: number = FALLBACK_USD_TO_INR
): CheckoutQuote {
  if (currency === "INR") {
    const rupees = Math.round((pricing.priceUsd / 100) * inrRate);
    return {
      currency: "INR",
      amount: rupees * 100,
      displayPrice: `₹${rupees}`,
      compareAtPrice: usdDisplayToInr(pricing.compareAtPrice, inrRate),
    };
  }

  return {
    currency: "USD",
    amount: pricing.priceUsd,
    displayPrice: pricing.displayPrice,
    compareAtPrice: pricing.compareAtPrice,
  };
}
