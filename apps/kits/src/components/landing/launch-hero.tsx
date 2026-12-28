import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { LibraryUiPreview } from "@/components/library/library-ui-preview";
import {
  ResumeHeroPreview,
  ResumeLaunchStats,
} from "@/components/landing/resume-hero-preview";
import { PriceTag } from "@/components/price-tag";
import { SaasStats } from "@/components/saas-bento";
import {
  CREATOR_NAME,
  PRODUCTS,
  SITE_NAME,
  type ProductSlug,
} from "@/lib/constants";
import type { ProductPricing } from "@/lib/launch";
import { getProductCheckoutPath } from "@/lib/product-access";
import { SHELL } from "@/lib/layout";

const BUILDER_OS_TRUST = [
  "Private library",
  "Inline variables",
  "Lifetime access",
] as const;

const RESUME_TRUST = [
  "Live A4 preview",
  "Exact proven template",
  "Unlimited edits & prints",
] as const;

type LaunchHeroProps = {
  productSlug: ProductSlug;
  pricing: ProductPricing;
};

export function LaunchHero({ productSlug, pricing }: LaunchHeroProps) {
  const product = PRODUCTS[productSlug];
  const checkoutPath = getProductCheckoutPath(productSlug);
  const isBuilderOs = productSlug === "builder-os-v1";
  const isResumeKit = productSlug === "resume-builder";
  const showSplitLayout = isBuilderOs || isResumeKit;
  const trustItems = isBuilderOs ? BUILDER_OS_TRUST : RESUME_TRUST;
  const spotsClaimed = pricing.spotsTotal - pricing.spotsLeft;
  const spotsProgress =
    pricing.spotsTotal > 0
      ? Math.min(100, (spotsClaimed / pricing.spotsTotal) * 100)
      : 0;

  return (
    <section className="hero">
      <div className="hero-glow pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="hero-mesh pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="hero-dot-grid pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden />

      <div className={`${SHELL} hero-shell`}>
        <div className={showSplitLayout ? "hero-grid" : "mx-auto max-w-3xl"}>
          <div className={`hero-copy ${!showSplitLayout ? "text-center" : ""}`}>
            <div className="hero-badge landing-fade-up chip-live">
              <span className="chip-dot" aria-hidden />
              Launching now on {SITE_NAME}
              <span className="text-muted-2">·</span>
              {pricing.spotsLeft} spots left
            </div>

            <p className="landing-fade-up mt-4 text-[12px] font-medium uppercase tracking-[0.14em] text-muted-2">
              New kit by {CREATOR_NAME}
            </p>

            {isResumeKit ? (
              <h1 className="hero-headline landing-fade-up landing-fade-up-delay-1">
                <span className="hero-headline-line">{product.name}</span>
                <span className="hero-headline-line hero-headline-line--accent">
                  Print-perfect in minutes
                </span>
              </h1>
            ) : (
              <h1 className="hero-headline landing-fade-up landing-fade-up-delay-1">
                <span className="hero-headline-line">{product.name}</span>
              </h1>
            )}

            <p className="hero-lede landing-fade-up landing-fade-up-delay-2">
              {isResumeKit
                ? "Stop fighting Word templates. Fill every section, watch your resume update live on a real A4 page, then print a PDF that actually gets read."
                : product.tagline}
            </p>

            <div
              className={`hero-action landing-fade-up landing-fade-up-delay-3 ${
                !showSplitLayout ? "items-center" : ""
              }`}
            >
              {pricing.isLaunch && pricing.compareAtPrice && (
                <div className="launch-spots-track">
                  <div className="launch-spots-track-meta">
                    <span>
                      <strong className="text-ink">{pricing.spotsLeft}</strong> launch spots
                      left at {pricing.displayPrice}
                    </span>
                    <span className="text-muted-2">
                      then {pricing.compareAtPrice}
                    </span>
                  </div>
                  <div
                    className="launch-spots-track-bar"
                    role="progressbar"
                    aria-valuenow={spotsClaimed}
                    aria-valuemin={0}
                    aria-valuemax={pricing.spotsTotal}
                    aria-label={`${spotsClaimed} of ${pricing.spotsTotal} launch spots claimed`}
                  >
                    <span
                      className="launch-spots-track-fill"
                      style={{ width: `${spotsProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="hero-price-block">
                <PriceTag
                  displayPrice={pricing.displayPrice}
                  compareAtPrice={pricing.compareAtPrice}
                  size="lg"
                  className={`${showSplitLayout ? "justify-center lg:justify-start" : "justify-center"}`}
                />
                <p className="hero-price-note">
                  {pricing.isLaunch && pricing.compareAtPrice ? (
                    <>
                      First {pricing.spotsTotal} buyers on {SITE_NAME} · then{" "}
                      {pricing.compareAtPrice} forever
                    </>
                  ) : (
                    <>
                      One-time on {SITE_NAME} · lifetime access
                    </>
                  )}
                </p>
              </div>

              <Link
                href={checkoutPath}
                className={`btn-primary btn-lg hero-cta ${showSplitLayout ? "mx-auto lg:mx-0" : "mx-auto"}`}
              >
                <span className="sm:hidden">
                  {isResumeKit ? "Unlock & print" : "Get access"} — {pricing.displayPrice}
                </span>
                <span className="hidden sm:inline">
                  {isResumeKit
                    ? `Unlock & print — ${pricing.displayPrice}`
                    : `Get instant access — ${pricing.displayPrice}`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <p className="hero-microcopy">
                One-time purchase · sign in to checkout · no subscription
              </p>

              <ul
                className={`hero-trust ${!showSplitLayout ? "justify-center" : ""}`}
                aria-label="Included"
              >
                {trustItems.map((item) => (
                  <li key={item} className="hero-trust-item">
                    <Check className="h-3.5 w-3.5 text-razorpay" strokeWidth={2.5} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {showSplitLayout && (
              <div className="hero-preview-mobile landing-fade-up landing-fade-up-delay-2">
                <div className="hero-preview-wrap">
                  {isBuilderOs ? (
                    <LibraryUiPreview mobilePeek />
                  ) : (
                    <ResumeHeroPreview mobilePeek />
                  )}
                </div>
              </div>
            )}
          </div>

          {showSplitLayout && (
            <div className="hero-preview-desktop landing-fade-up landing-fade-up-delay-2">
              <div className="hero-preview-wrap">
                {isBuilderOs ? (
                  <LibraryUiPreview />
                ) : (
                  <ResumeHeroPreview />
                )}
              </div>
            </div>
          )}
        </div>

        {isBuilderOs && (
          <div className="hero-stats landing-fade-up landing-fade-up-delay-3">
            <SaasStats />
          </div>
        )}

        {isResumeKit && (
          <div className="hero-stats landing-fade-up landing-fade-up-delay-3">
            <ResumeLaunchStats />
          </div>
        )}
      </div>
    </section>
  );
}
