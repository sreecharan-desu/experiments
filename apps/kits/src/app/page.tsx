import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { auth } from "@/auth";
import { FaqAccordion } from "@/components/faq-accordion";
import { KitsHero } from "@/components/landing/kits-hero";
import { LaunchHero } from "@/components/landing/launch-hero";
import { LiveProductsGrid } from "@/components/landing/live-products-grid";
import { SaasBento } from "@/components/saas-bento";
import { Section, CtaBanner } from "@/components/section";
import { StickyCta } from "@/components/sticky-cta";
import { TwitterFollowSection } from "@/components/twitter-follow-section";
import {
  landingFaq,
  launchOutcomes,
  launchPageFaq,
  resumeLaunchOutcomes,
  resumeLaunchPageFaq,
  storePillars,
} from "@/lib/content";
import {
  getCatalogItem,
  getLiveCatalog,
  PRODUCTS,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  TWITTER_HANDLE,
  type ProductSlug,
} from "@/lib/constants";
import { LAUNCH_PRODUCT, getActiveLaunch, getProductPricing } from "@/lib/launch";
import { getProductCheckoutPath } from "@/lib/product-access";
import { SHELL, SECTION_PY } from "@/lib/layout";

export const dynamic = "force-dynamic";

async function getLivePricing() {
  const live = getLiveCatalog();
  const entries = await Promise.all(
    live.map(async (product) => {
      const slug = product.slug as ProductSlug;
      const pricing =
        slug in PRODUCTS ? await getProductPricing(slug) : undefined;
      return [slug, pricing] as const;
    })
  );
  return Object.fromEntries(entries.filter(([, p]) => p)) as Partial<
    Record<ProductSlug, Awaited<ReturnType<typeof getProductPricing>>>
  >;
}

export async function generateMetadata(): Promise<Metadata> {
  const launch = await getActiveLaunch();
  const live = getLiveCatalog();

  if (launch) {
    const product = PRODUCTS[launch.productSlug];
    const title = `${product.name} — launch on ${SITE_NAME}`;
    const description = `${launch.pricing.spotsLeft} launch spots left at ${launch.pricing.displayPrice}. ${product.tagline} — on ${SITE_NAME}, digital playbooks for builders.`;

    return {
      title,
      description,
      openGraph: {
        title: `${title}`,
        description,
        url: SITE_URL,
        siteName: SITE_NAME,
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        site: `@${TWITTER_HANDLE}`,
        creator: `@${TWITTER_HANDLE}`,
        title,
        description,
      },
    };
  }

  const title = `${SITE_NAME} — digital playbooks for builders`;
  const description = `${SITE_TAGLINE} ${live.length} kits live now.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: SITE_URL,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      site: `@${TWITTER_HANDLE}`,
      creator: `@${TWITTER_HANDLE}`,
      title,
      description,
    },
  };
}

export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    redirect("/products");
  }

  const launch = await getActiveLaunch();
  const live = getLiveCatalog();
  const pricingBySlug = await getLivePricing();

  if (launch) {
    const { productSlug, pricing } = launch;
    const product = PRODUCTS[productSlug];
    const checkoutPath = getProductCheckoutPath(productSlug);
    const otherProducts = live.filter((p) => p.slug !== productSlug);
    const isBuilderOs = productSlug === "builder-os-v1";
    const isResumeKit = productSlug === "resume-builder";
    const launchOutcomesList = isResumeKit
      ? resumeLaunchOutcomes
      : launchOutcomes;
    const launchFaqList = isResumeKit ? resumeLaunchPageFaq : launchPageFaq;
    const catalogItem = getCatalogItem(productSlug);

    return (
      <div className="min-h-screen pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] text-ink sm:pb-0">
        <LaunchHero productSlug={productSlug} pricing={pricing} />

        {isBuilderOs && (
          <Section
            eyebrow={product.name}
            title="Four systems. One workspace."
            subtitle="Everything you need to freelance, ship products, grow on X, and code with AI — in one organized library."
            className="bg-surface/60"
          >
            <SaasBento />
            <div className="mt-12 text-center">
              <Link
                href={checkoutPath}
                className="btn-primary btn-lg inline-flex rounded-xl px-8"
              >
                Unlock {product.name} — {pricing.displayPrice}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Section>
        )}

        {isResumeKit && (
          <Section
            eyebrow={product.name}
            title="Fill in. Preview live. Print perfect."
            subtitle="A focused resume editor — not a generic template dump. See every change on a real A4 page before you pay."
            className="bg-surface/60"
          >
            <div className="grid gap-4 md:grid-cols-3">
              {(catalogItem?.highlights ?? []).map((highlight) => (
                <article key={highlight} className="outcome-card">
                  <h3 className="text-[15px] font-bold tracking-tight text-ink">
                    {highlight}
                  </h3>
                </article>
              ))}
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/resume-builder"
                className="btn-secondary btn-lg inline-flex rounded-xl px-8"
              >
                Try the editor
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={checkoutPath}
                className="btn-primary btn-lg inline-flex rounded-xl px-8"
              >
                Unlock & print — {pricing.displayPrice}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Section>
        )}

        {otherProducts.length > 0 && (
          <Section
            title="More from Kits"
            subtitle="Other live kits on the store — each one a focused tool, pay once and keep forever."
          >
            <LiveProductsGrid
              products={otherProducts}
              pricingBySlug={pricingBySlug}
            />
            <div className="mt-8 text-center">
              <Link href="/products" className="nav-catalog inline-flex">
                View full catalog
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </div>
          </Section>
        )}

        <Section
          eyebrow="Outcomes"
          title={`What you get with ${product.name}`}
          subtitle="Practical systems — not another Notion dump you'll never open."
        >
          <div className="grid gap-4 md:grid-cols-3">
            {launchOutcomesList.map((item) => (
              <article key={item.title} className="outcome-card">
                <h3 className="text-[15px] font-bold tracking-tight text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </Section>

        <TwitterFollowSection />

        <section
          id="faq"
          className={`border-b border-line bg-surface/40 ${SECTION_PY}`}
        >
          <div className={SHELL}>
            <div className="grid gap-10 lg:grid-cols-[minmax(0,320px)_1fr] lg:gap-16 xl:gap-20">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <p className="section-eyebrow">Support</p>
                <h2 className="text-[clamp(1.875rem,3.5vw,2.75rem)] font-extrabold tracking-[-0.035em] text-ink">
                  Common questions
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  About {product.name}, your account, and how checkout works.
                </p>
              </div>
              <FaqAccordion items={launchFaqList} />
            </div>
          </div>
        </section>

        <CtaBanner
          title={`Launch price ${pricing.displayPrice} — ends soon`}
          subtitle={`${pricing.spotsLeft} spots left at launch pricing on ${SITE_NAME}. Then ${pricing.compareAtPrice} forever.`}
          href={checkoutPath}
          buttonLabel={`Get ${product.name} — ${pricing.displayPrice}`}
          displayPrice={pricing.displayPrice}
          compareAtPrice={pricing.compareAtPrice}
        />

        <StickyCta
          href={checkoutPath}
          label="Get access"
          displayPrice={pricing.displayPrice}
          compareAtPrice={pricing.compareAtPrice}
          spotsLeft={pricing.spotsLeft}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-ink">
      <KitsHero liveCount={live.length} />

      <Section
        title="Available now"
        subtitle={`Live kits on ${SITE_NAME} — pick what you need and start shipping.`}
      >
        <LiveProductsGrid
          products={live}
          pricingBySlug={pricingBySlug}
          featuredSlug={LAUNCH_PRODUCT}
        />
      </Section>

      <Section
        eyebrow="Why Kits"
        title="Built for builders who ship"
        subtitle="One store, focused tools — not a subscription maze."
        className="bg-surface/60"
      >
        <div className="grid gap-4 md:grid-cols-3">
          {storePillars.map((item) => (
            <article key={item.title} className="outcome-card">
              <h3 className="text-[15px] font-bold tracking-tight text-ink">
                {item.title}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <TwitterFollowSection />

      <section id="faq" className={`border-b border-line bg-surface/40 ${SECTION_PY}`}>
        <div className={SHELL}>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,320px)_1fr] lg:gap-16 xl:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className="section-eyebrow">Support</p>
              <h2 className="text-[clamp(1.875rem,3.5vw,2.75rem)] font-extrabold tracking-[-0.035em] text-ink">
                Common questions
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">
                Accounts, checkout, access, and how {SITE_NAME} works.
              </p>
            </div>
            <FaqAccordion items={landingFaq} />
          </div>
        </div>
      </section>

      <CtaBanner
        title={`Explore ${SITE_NAME}`}
        subtitle="Browse every live kit and see what's shipping next."
        href="/products"
        buttonLabel="View all kits"
      />
    </div>
  );
}
