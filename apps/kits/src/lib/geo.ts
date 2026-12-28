import type { CheckoutCurrency } from "@/lib/currency";

/** Best-effort country code (ISO-3166 alpha-2) from edge/CDN headers. */
export function resolveCountryFromHeaders(headers: Headers): string | null {
  const raw =
    headers.get("x-vercel-ip-country") ??
    headers.get("cf-ipcountry") ??
    headers.get("x-country") ??
    null;
  const code = raw?.trim().toUpperCase();
  return code && code.length === 2 ? code : null;
}

/**
 * India-favoured, globally purchasable.
 *
 * INR is the default so Indian buyers always get UPI, QR, netbanking and
 * wallets (all INR-only) — even when geo detection misses (VPN, missing CDN
 * header, unknown country). International buyers we positively detect get the
 * USD card flow; everyone else can still pay by card on the INR order, so
 * nobody in the world is blocked from purchasing.
 */
export function resolveCheckoutCurrency(headers: Headers): CheckoutCurrency {
  const country = resolveCountryFromHeaders(headers);
  if (country && country !== "IN") return "USD";
  return "INR";
}
