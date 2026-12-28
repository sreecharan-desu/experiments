import { FALLBACK_USD_TO_INR } from "@/lib/currency";

const TTL_MS = 12 * 60 * 60 * 1000; // refresh at most twice a day
const FX_ENDPOINT = "https://open.er-api.com/v6/latest/USD";

let cache: { rate: number; fetchedAt: number } | null = null;

function envOverrideRate(): number | null {
  const raw = Number(process.env.USD_TO_INR);
  return Number.isFinite(raw) && raw > 0 ? raw : null;
}

/**
 * Live USD→INR rate for pricing Indian (INR) checkouts.
 *
 * Order of precedence:
 *   1. USD_TO_INR env override (manual pin, if set)
 *   2. In-memory cache (refreshed ~twice daily)
 *   3. Live fetch from a free, key-less FX API
 *   4. Stale cache, then a hardcoded fallback — so checkout never breaks
 *
 * Used only for the INR amount Razorpay charges Indian buyers; international
 * (USD) orders are converted to INR live by Razorpay itself at settlement.
 */
export async function getUsdToInrRate(): Promise<number> {
  const override = envOverrideRate();
  if (override) return override;

  if (cache && Date.now() - cache.fetchedAt < TTL_MS) {
    return cache.rate;
  }

  try {
    const res = await fetch(FX_ENDPOINT, { next: { revalidate: 43200 } });
    if (res.ok) {
      const data = await res.json();
      const rate = Number(data?.rates?.INR);
      if (Number.isFinite(rate) && rate > 0) {
        cache = { rate, fetchedAt: Date.now() };
        return rate;
      }
    }
  } catch {
    // network/parse failure — fall through to stale cache or fallback
  }

  if (cache) return cache.rate;
  return FALLBACK_USD_TO_INR;
}
