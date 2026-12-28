"use client";

import Link from "next/link";
import { ArrowLeft, Check, Lock, Shield } from "lucide-react";
import { SignInForm } from "@/components/auth/sign-in-form";
import { PriceTag } from "@/components/price-tag";
import { BuilderOsMark } from "@/components/icons/builder-os-mark";
import { CREATOR_NAME, PRODUCTS, SITE_NAME, SITE_TAGLINE, type ProductSlug } from "@/lib/constants";
import type { ProductPricing } from "@/lib/launch";
import { isCheckoutCallback } from "@/lib/product-access";
import { SHELL } from "@/lib/layout";

const TRUST_POINTS = [
  "Google, GitHub, or magic link",
  "One account for every kit",
  "Purchases tied to your email",
] as const;

type LoginPageClientProps = {
  callbackUrl: string;
  checkoutProductSlug?: ProductSlug | null;
  checkoutPricing?: ProductPricing | null;
};

export function LoginPageClient({
  callbackUrl,
  checkoutProductSlug,
  checkoutPricing,
}: LoginPageClientProps) {
  const isCheckout = isCheckoutCallback(callbackUrl);
  const product =
    checkoutProductSlug && checkoutProductSlug in PRODUCTS
      ? PRODUCTS[checkoutProductSlug]
      : null;

  return (
    <section className="login-shell min-h-[calc(100dvh-3.5rem)]">
      <div className="login-bg" aria-hidden>
        <div className="login-bg-mesh" />
        <div className="login-bg-grid" />
        <div className="login-bg-glow" />
      </div>

      <div className={`${SHELL} login-layout`}>
        <aside className="login-brand">
          <Link href="/" className="login-back">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back to {SITE_NAME}
          </Link>

          <div className="login-brand-body">
            <div className="login-brand-mark">
              <BuilderOsMark size={44} variant="light" showBadge={false} />
              <div>
                <p className="login-brand-name">{SITE_NAME}</p>
                <p className="login-brand-by">by {CREATOR_NAME}</p>
              </div>
            </div>

            {isCheckout && product ? (
              <>
                <div className="login-checkout-pill">
                  <span className="login-checkout-pill-dot" aria-hidden />
                  Step 1 of 2 · Secure checkout
                </div>
                <h1 className="login-brand-title">
                  Continue to
                  <span className="login-brand-title-accent">{product.name}</span>
                </h1>
                <p className="login-brand-lede">{product.tagline}</p>
                {checkoutPricing && (
                  <div className="login-brand-price">
                    <PriceTag
                      displayPrice={checkoutPricing.displayPrice}
                      compareAtPrice={checkoutPricing.compareAtPrice}
                      size="md"
                    />
                    {checkoutPricing.isLaunch && (
                      <p className="login-brand-price-note">
                        {checkoutPricing.spotsLeft} launch spots left
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <h1 className="login-brand-title">
                  Welcome back to
                  <span className="login-brand-title-accent">{SITE_NAME}</span>
                </h1>
                <p className="login-brand-lede">{SITE_TAGLINE}</p>
              </>
            )}

            <ul className="login-trust" aria-label="Sign-in benefits">
              {TRUST_POINTS.map((item) => (
                <li key={item} className="login-trust-item">
                  <span className="login-trust-icon">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="login-brand-foot">
            <Shield className="h-3.5 w-3.5" strokeWidth={2} />
            Encrypted sign-in · no passwords to remember
          </p>
        </aside>

        <div className="login-panel">
          <div className="login-card">
            <div className="login-card-head">
              <p className="login-card-eyebrow">
                {isCheckout ? "Account required" : "Member access"}
              </p>
              <h2 className="login-title">
                {isCheckout ? "Sign in to continue" : "Sign in"}
              </h2>
              <p className="login-subtitle">
                {isCheckout
                  ? "Pick a method below — checkout opens instantly after."
                  : "Your kits, purchases, and library — all in one place."}
              </p>
            </div>

            <SignInForm intent={isCheckout ? "checkout" : "default"} />

            <p className="login-card-foot">
              <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              {isCheckout
                ? "New here? Your Kits account is created automatically on first sign-in."
                : "New to Kits? Sign in once — your account is created for you."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
