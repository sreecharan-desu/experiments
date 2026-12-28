import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/auth";
import { FaqAccordion } from "@/components/faq-accordion";
import { BuilderOsMark } from "@/components/icons/builder-os-mark";
import { ProductMarketingCheckout } from "@/components/product/product-marketing-checkout";
import { CheckoutOsList } from "@/components/checkout/checkout-os-tiles";
import { SaasBento } from "@/components/saas-bento";
import { launchOutcomes, productFaq } from "@/lib/content";
import { PRODUCTS, SITE_NAME, SITE_URL } from "@/lib/constants";
import { getProductPricing } from "@/lib/launch";
import { getOwnedProductsForEmail } from "@/lib/product-ownership";
import { SHELL, SECTION_PY } from "@/lib/layout";

export const dynamic = "force-dynamic";

const PRODUCT_SLUG = "builder-os-v1" as const;
const product = PRODUCTS[PRODUCT_SLUG];

const INCLUDES = [
  "Private web library — browse, search, copy",
  "725+ prompts across 4 operating systems",
  "Lifetime access — pay once, keep forever",
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const pricing = await getProductPricing(PRODUCT_SLUG);
  const title = `${product.name} — ${pricing.displayPrice}`;
  const description = product.description;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      url: `${SITE_URL}/builder-os-v1`,
      siteName: SITE_NAME,
      type: "website",
    },
  };
}

export default async function BuilderOsMarketingPage() {
  const pricing = await getProductPricing(PRODUCT_SLUG);
  const session = await auth();
  const ownedProducts = session?.user?.email
    ? await getOwnedProductsForEmail(session.user.email)
    : [];
  const owned = ownedProducts.find((p) => p.productSlug === PRODUCT_SLUG);

  return (
    <div className="min-h-full bg-paper text-ink">
      <section className="product-marketing-shell border-b border-line">
        <div className={`${SHELL} py-6 sm:py-8`}>
          <Link href="/products" className="checkout-back">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            All products
          </Link>
        </div>

        <div className={`${SHELL} pb-12 sm:pb-16 lg:pb-20`}>
          <div className="product-marketing-layout">
            <div className="product-marketing-copy">
              {pricing.isLaunch && !owned && (
                <div className="checkout-launch-badge mb-5">
                  <span className="checkout-launch-badge-dot" aria-hidden />
                  {pricing.spotsLeft} launch spots left at {pricing.displayPrice}
                </div>
              )}

              <div className="checkout-product mb-6">
                <BuilderOsMark size={48} variant="light" showBadge={false} />
                <div className="min-w-0">
                  <h1 className="checkout-product-title">{product.name}</h1>
                  <p className="checkout-product-tagline">{product.tagline}</p>
                </div>
              </div>

              <p className="max-w-xl text-[15px] leading-relaxed text-muted sm:text-[16px]">
                {product.description}
              </p>

              <div className="mt-8">
                <CheckoutOsList />
              </div>

              <div className={`mt-12 ${SECTION_PY} border-t border-line pt-10`}>
                <p className="section-eyebrow">Inside the library</p>
                <h2 className="mt-2 text-[clamp(1.5rem,3vw,2rem)] font-extrabold tracking-[-0.03em] text-ink">
                  Four systems. One workspace.
                </h2>
                <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-muted">
                  Freelance, product, X growth, and AI — organized templates you
                  copy and use the same day.
                </p>
                <div className="mt-8">
                  <SaasBento />
                </div>
              </div>

              <div className="mt-12 border-t border-line pt-10">
                <p className="section-eyebrow">Outcomes</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  {launchOutcomes.map((item) => (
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
              </div>

              <div className="mt-12 border-t border-line pt-10 lg:hidden">
                <p className="section-eyebrow">FAQ</p>
                <h2 className="mt-2 text-[clamp(1.25rem,2.5vw,1.5rem)] font-extrabold tracking-tight text-ink">
                  Common questions
                </h2>
                <div className="mt-6">
                  <FaqAccordion items={productFaq} />
                </div>
              </div>
            </div>

            <aside className="product-marketing-aside">
              <ProductMarketingCheckout
                productSlug={PRODUCT_SLUG}
                pricing={pricing}
                includes={INCLUDES}
                owned={Boolean(owned)}
                accessUrl={owned?.accessUrl}
              />

              <div className="mt-8 hidden lg:block">
                <p className="section-eyebrow">FAQ</p>
                <h2 className="mt-2 text-[clamp(1.25rem,2.5vw,1.5rem)] font-extrabold tracking-tight text-ink">
                  Common questions
                </h2>
                <div className="mt-6">
                  <FaqAccordion items={productFaq} />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
