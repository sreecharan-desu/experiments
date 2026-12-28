"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Script from "next/script";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Loader2, Lock } from "lucide-react";
import {
  CheckoutLaunchMeter,
  CheckoutOsList,
} from "@/components/checkout/checkout-os-tiles";
import { BuilderOsMark } from "@/components/icons/builder-os-mark";
import { PriceTag } from "@/components/price-tag";
import { PRODUCTS, SITE_NAME, SITE_URL, type ProductSlug } from "@/lib/constants";
import {
  getCheckoutQuote,
  type CheckoutCurrency,
  DEFAULT_CHECKOUT_CURRENCY,
  FALLBACK_USD_TO_INR,
} from "@/lib/currency";
import { getRazorpayCheckoutTheme, getRazorpayLogoUrl } from "@/lib/theme";
import type { ProductPricing } from "@/lib/launch";
import { SHELL } from "@/lib/layout";
import { getCheckoutLoginPath, getProductSuccessPath } from "@/lib/product-access";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

const PRODUCT_INCLUDES: Record<ProductSlug, readonly string[]> = {
  "builder-os-v1": [
    "Private web library — browse, search, copy",
    "725+ prompts across 4 operating systems",
    "Lifetime access — pay once, keep forever",
  ],
  "resume-builder": [
    "Live A4 preview with the exact shipped template",
    "Edit every section — unlimited updates after purchase",
    "Print or save PDF as many times as you want",
  ],
};

export default function CheckoutClient({
  defaultPricing,
}: {
  defaultPricing: ProductPricing;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const productSlug = (searchParams.get("product") ??
    "builder-os-v1") as ProductSlug;
  const autoCheckout = searchParams.get("auto") === "1";
  const product = PRODUCTS[productSlug];
  const email = session?.user?.email ?? "";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devMode, setDevMode] = useState(false);
  const [currency, setCurrency] = useState<CheckoutCurrency>(
    DEFAULT_CHECKOUT_CURRENCY
  );
  const [inrRate, setInrRate] = useState(FALLBACK_USD_TO_INR);
  const [pricing, setPricing] = useState<ProductPricing>(defaultPricing);
  const autoTriggered = useRef(false);

  const quote = useMemo(
    () => getCheckoutQuote(pricing, currency, inrRate),
    [pricing, currency, inrRate]
  );

  const included = PRODUCT_INCLUDES[productSlug] ?? PRODUCT_INCLUDES["builder-os-v1"];
  const isBuilderOs = productSlug === "builder-os-v1";

  useEffect(() => {
    if (!product) {
      router.replace("/");
    }
  }, [product, router]);

  useEffect(() => {
    fetch("/api/checkout/config")
      .then((r) => r.json())
      .then((data) => {
        setDevMode(Boolean(data.devMode));
        if (data.currency === "INR" || data.currency === "USD") {
          setCurrency(data.currency);
        }
        if (typeof data.inrRate === "number" && data.inrRate > 0) {
          setInrRate(data.inrRate);
        }
      })
      .catch(() => setDevMode(false));
  }, []);

  useEffect(() => {
    fetch(`/api/pricing?product=${productSlug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.displayPrice) setPricing(data as ProductPricing);
      })
      .catch(() => {});
  }, [productSlug]);

  const handleCheckout = useCallback(async () => {
    if (!email || !email.includes("@")) {
      router.replace(getCheckoutLoginPath(productSlug, autoCheckout));
      return;
    }

    setError("");
    setLoading(true);

    try {
      const lookupRes = await fetch("/api/purchases/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productSlug }),
      });
      const lookupData = await lookupRes.json();
      if (lookupRes.status === 401) {
        router.replace(getCheckoutLoginPath(productSlug, autoCheckout));
        return;
      }
      if (lookupRes.ok && lookupData.found && lookupData.libraryUrl) {
        if (productSlug === "resume-builder") {
          const separator = lookupData.libraryUrl.includes("?") ? "&" : "?";
          router.push(`${lookupData.libraryUrl}${separator}print=1`);
        } else {
          router.push(lookupData.libraryUrl);
        }
        return;
      }

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productSlug }),
      });

      const orderData = await orderRes.json();
      if (orderRes.status === 401) {
        router.replace(getCheckoutLoginPath(productSlug, autoCheckout));
        return;
      }
      if (!orderRes.ok) {
        throw new Error(orderData.error ?? "Failed to create order");
      }

      if (orderData.devMode) {
        const devRes = await fetch("/api/razorpay/dev-purchase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productSlug }),
        });
        const devData = await devRes.json();
        if (!devRes.ok) {
          throw new Error(devData.error ?? "Dev checkout failed");
        }
        if (productSlug === "resume-builder") {
          router.push(
            getProductSuccessPath(productSlug, devData.paymentId, { print: true })
          );
          return;
        }
        router.push(`/success?payment_id=${devData.paymentId}`);
        return;
      }

      const options = {
        key: orderData.key,
        amount: orderData.amount,
        currency: orderData.currency,
        name: SITE_NAME,
        description: product.name,
        order_id: orderData.orderId,
        prefill: { email },
        image: getRazorpayLogoUrl(SITE_URL, window.location.origin),
        theme: getRazorpayCheckoutTheme(),
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...response,
              productSlug,
            }),
          });

          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setError(verifyData.error ?? "Payment verification failed");
            setLoading(false);
            return;
          }

          if (productSlug === "resume-builder") {
            router.push(
              getProductSuccessPath(
                productSlug,
                response.razorpay_payment_id,
                { print: true }
              )
            );
            return;
          }

          router.push(`/success?payment_id=${response.razorpay_payment_id}`);
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }, [email, product, router, productSlug, autoCheckout]);

  useEffect(() => {
    if (status !== "authenticated" || !autoCheckout || !email || autoTriggered.current || loading) {
      return;
    }
    autoTriggered.current = true;
    void handleCheckout();
  }, [autoCheckout, email, handleCheckout, loading, status]);

  if (!product) return null;

  if (status === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const payLabel = devMode ? "Complete test purchase" : `Pay ${quote.displayPrice}`;

  return (
    <>
      {!devMode && (
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      )}

      <section className="checkout-shell">
        <div className="checkout-bg" aria-hidden="true">
          <div className="checkout-bg-mesh" />
          <div className="checkout-bg-grid" />
        </div>

        <div className={`${SHELL} checkout-page relative py-8 sm:py-12 lg:py-14`}>
          <div className="checkout-page-header">
            <Link href="/" className="checkout-back">
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Back to Kits
            </Link>
            {devMode && (
              <span className="checkout-dev-pill">Dev mode · no charge</span>
            )}
          </div>

          <div className="checkout-layout">
            <div className="checkout-copy">
              {pricing.isLaunch && (
                <div className="checkout-launch-badge">
                  <span className="checkout-launch-badge-dot" aria-hidden="true" />
                  {pricing.spotsLeft} launch spots left at {quote.displayPrice}
                </div>
              )}

              <div className="checkout-product">
                {isBuilderOs ? (
                  <BuilderOsMark size={48} variant="light" showBadge={false} />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-lg font-extrabold text-paper">
                    R
                  </div>
                )}
                <div className="min-w-0">
                  <h1 className="checkout-product-title">{product.name}</h1>
                  <p className="checkout-product-tagline">{product.tagline}</p>
                </div>
              </div>

              {isBuilderOs && <CheckoutOsList />}

              <ul className="checkout-includes">
                {included.map((item) => (
                  <li key={item} className="checkout-includes-item">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-razorpay"
                      strokeWidth={2.5}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="checkout-form-wrap">
              <div className="checkout-panel">
                <div className="checkout-order">
                  <div>
                    <p className="checkout-order-label">Total</p>
                    <p className="checkout-order-meta">One-time · lifetime access</p>
                  </div>
                  <PriceTag
                    displayPrice={quote.displayPrice}
                    compareAtPrice={quote.compareAtPrice}
                    size="md"
                  />
                </div>

                {pricing.isLaunch && (
                  <CheckoutLaunchMeter
                    spotsLeft={pricing.spotsLeft}
                    spotsTotal={pricing.spotsTotal}
                    className="checkout-panel-launch"
                  />
                )}

                <div className="checkout-divider" />

                <form
                  className="checkout-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!loading) void handleCheckout();
                  }}
                >
                  <div className="rounded-xl border border-line bg-surface/60 px-3.5 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-2">
                      Signed in as
                    </p>
                    <p className="mt-1 truncate text-[14px] font-semibold text-ink">
                      {email}
                    </p>
                  </div>

                  {error && <p className="checkout-error">{error}</p>}

                  <button
                    type="submit"
                    aria-busy={loading}
                    className={cn(
                      "btn-primary btn-lg checkout-pay group",
                      loading && "checkout-pay--loading"
                    )}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {devMode ? "Completing…" : "Opening checkout…"}
                      </>
                    ) : (
                      <>
                        {payLabel}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>

                  <p className="checkout-pay-note">
                    Step 2 of 2 · Cards processed securely by Razorpay
                  </p>
                </form>

                <div className="checkout-trust-row">
                  <span className="checkout-trust-item">
                    <Check className="h-3 w-3 text-razorpay" strokeWidth={2.5} />
                    One-time
                  </span>
                  <span className="checkout-trust-item">
                    <Check className="h-3 w-3 text-razorpay" strokeWidth={2.5} />
                    Instant access
                  </span>
                  <span className="checkout-trust-item">
                    <Lock className="h-3 w-3 text-razorpay" strokeWidth={2.5} />
                    Encrypted
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
