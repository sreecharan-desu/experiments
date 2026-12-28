import type { Metadata } from "next";
import { CatalogHero } from "@/components/landing/catalog-hero";
import { ProductCard } from "@/components/product-card";
import { Section } from "@/components/section";
import {
  CREATOR_NAME,
  getLiveCatalog,
  getOwnableCatalog,
  getUpcomingCatalog,
  type ProductSlug,
} from "@/lib/constants";
import { LAUNCH_PRODUCT, getProductPricing } from "@/lib/launch";
import { getOwnedProductsForSession } from "@/lib/product-ownership";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catalog",
  description: `Browse all digital products from ${CREATOR_NAME} — live kits and upcoming releases.`,
};

export default async function ProductsPage() {
  const live = getLiveCatalog();
  const upcoming = getUpcomingCatalog();
  const { slugs: ownedSlugs } = await getOwnedProductsForSession();
  const ownedSet = new Set(ownedSlugs);

  const owned = getOwnableCatalog().filter((product) =>
    ownedSet.has(product.slug as ProductSlug)
  );
  const available = live.filter(
    (product) => !ownedSet.has(product.slug as ProductSlug)
  );

  const pricingBySlug = {
    "resume-builder": await getProductPricing("resume-builder"),
  } as const;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <CatalogHero
        liveCount={available.length}
        ownedCount={owned.length}
        upcomingCount={upcoming.length}
      />

      {owned.length > 0 && (
        <Section
          eyebrow="Owned"
          title="Your kits"
          subtitle="Open any kit you've already purchased."
          className="border-t-0"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {owned.map((product) => (
              <ProductCard key={product.slug} product={product} owned />
            ))}
          </div>
        </Section>
      )}

      {available.length > 0 && (
        <Section
          title="Available now"
          className={owned.length > 0 ? undefined : "border-t-0"}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {available.map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                featured={product.slug === LAUNCH_PRODUCT}
                pricing={
                  product.slug in pricingBySlug
                    ? pricingBySlug[product.slug as keyof typeof pricingBySlug]
                    : undefined
                }
              />
            ))}
          </div>
        </Section>
      )}

      {upcoming.length > 0 && (
        <Section
          eyebrow="Pipeline"
          title="Coming soon"
          subtitle="More kits are in development. This store grows as I ship."
          className="bg-surface/50"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
