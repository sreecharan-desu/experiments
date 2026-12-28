import { NextResponse } from "next/server";
import { isDevMode } from "@/lib/env";
import { resolveCheckoutCurrency } from "@/lib/geo";
import { getUsdToInrRate } from "@/lib/fx";

export async function GET(request: Request) {
  const currency = resolveCheckoutCurrency(request.headers);
  const inrRate = currency === "INR" ? await getUsdToInrRate() : null;
  return NextResponse.json({
    devMode: isDevMode(),
    currency,
    inrRate,
  });
}
