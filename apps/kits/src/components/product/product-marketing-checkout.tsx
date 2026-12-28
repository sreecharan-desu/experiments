"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, Check, Lock, Loader2 } from "lucide-react";
import { CheckoutLaunchMeter } from "@/components/checkout/checkout-os-tiles";
import { PriceTag } from "@/components/price-tag";
import { PRODUCTS, type ProductSlug } from "@/lib/constants";
import { getCheckoutQuote } from "@/lib/currency";
import type { ProductPricing } from "@/lib/launch";
import {
  getCheckoutLoginPath,
  getProductAppPath,
  getProductCheckoutPath,
} from "@/lib/product-access";

type ProductMarketingCheckoutProps = {
  productSlug: ProductSlug;
  pricing: ProductPricing;
  includes: readonly string[];
  owned?: boolean;
  accessUrl?: string;
};

export function ProductMarketingCheckout({
  productSlug,
  pricing: initialPricing,
  includes,
  owned: ownedInitially = false,
  accessUrl: accessUrlInitially,
}: ProductMarketingCheckoutProps) {
  const { data: session, status } = useSession();
  const product = PRODUCTS[productSlug];
  const [pricing, setPricing] = useState(initialPricing);
  const [owned, setOwned] = useState(ownedInitially);
  const [accessUrl, setAccessUrl] = useState(accessUrlInitially ?? null);

  useEffect(() => {
    fetch(`/api/pricing?product=${productSlug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.displayPrice) setPricing(data as ProductPricing);
      })
      .catch(() => {});
  }, [productSlug]);

  useEffect(() => {
    if (status !== "authenticated") {
      if (!ownedInitially) {
        setOwned(false);
        setAccessUrl(null);
      }
      return;
    }

    fetch("/api/products/owned")
      .then((r) => r.json())
      .then((data) => {
        const match = data.purchases?.find(
          (p: { productSlug: string }) => p.productSlug === productSlug
        );
        if (match) {
          setOwned(true);
          setAccessUrl(match.accessUrl ?? getProductAppPath(productSlug));
        }
      })
      .catch(() => {});
  }, [status, productSlug, ownedInitially]);

  const quote = getCheckoutQuote(pricing);
  const checkoutPath = getProductCheckoutPath(productSlug, true);
  const loginPath = getCheckoutLoginPath(productSlug, true);
  const isAuthenticated = status === "authenticated" && session?.user?.email;
  const openHref = accessUrl ?? getProductAppPath(productSlug);

  if (owned) {
    return (
      <div className="product-marketing-checkout">
        <div className="product-marketing-checkout-panel">
          <div className="rounded-xl border border-positive/25 bg-positive-bg px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-positive">
              You own this kit
            </p>
            <p className="mt-1 text-[14px] font-semibold text-ink">{product.name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Lifetime access is on your account — jump straight into the app.
            </p>
          </div>

          <Link
            href={openHref}
            className="btn-primary btn-lg checkout-pay group mt-4 w-full"
          >
            Open {product.name}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <div className="checkout-trust-row mt-4">
            <span className="checkout-trust-item">
              <Check className="h-3 w-3 text-razorpay" strokeWidth={2.5} />
              Purchased
            </span>
            <span className="checkout-trust-item">
              <Check className="h-3 w-3 text-razorpay" strokeWidth={2.5} />
              Unlimited access
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="product-marketing-checkout">
      <div className="product-marketing-checkout-panel">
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

        <ul className="product-marketing-checkout-includes">
          {includes.map((item) => (
            <li key={item} className="checkout-includes-item">
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-razorpay"
                strokeWidth={2.5}
              />
              {item}
            </li>
          ))}
        </ul>

        <div className="checkout-divider" />

        {status === "loading" ? (
          <div className="flex items-center justify-center gap-2 py-4 text-[13px] text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking account…
          </div>
        ) : isAuthenticated ? (
          <>
            <div className="rounded-xl border border-line bg-surface/60 px-3.5 py-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-2">
                Signed in as
              </p>
              <p className="mt-1 truncate text-[14px] font-semibold text-ink">
                {session.user.email}
              </p>
            </div>
            <Link
              href={checkoutPath}
              className="btn-primary btn-lg checkout-pay group mt-4 w-full"
            >
              Get {product.name} — {quote.displayPrice}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <p className="checkout-pay-note mt-3">
              Secure checkout · processed by Razorpay
            </p>
          </>
        ) : (
          <>
            <p className="text-[13px] leading-relaxed text-muted">
              Sign in with Google, GitHub, or a magic link — then pay once and
              open your {product.name} instantly.
            </p>
            <Link
              href={loginPath}
              className="btn-primary btn-lg checkout-pay group mt-4 w-full"
            >
              Sign in &amp; get access — {quote.displayPrice}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <p className="checkout-pay-note mt-3">
              Free account · no subscription
            </p>
          </>
        )}

        <div className="checkout-trust-row mt-4">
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
  );
}
