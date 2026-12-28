import { ProductCard } from "@/components/product-card";
import type { CatalogProduct } from "@/lib/constants";
import type { ProductPricing } from "@/lib/launch";
import type { ProductSlug } from "@/lib/constants";

type LiveProductsGridProps = {
  products: CatalogProduct[];
  pricingBySlug: Partial<Record<ProductSlug, ProductPricing>>;
  featuredSlug?: string;
};

export function LiveProductsGrid({
  products,
  pricingBySlug,
  featuredSlug,
}: LiveProductsGridProps) {
  if (products.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard
          key={product.slug}
          product={product}
          featured={product.slug === featuredSlug}
          pricing={
            product.slug in pricingBySlug
              ? pricingBySlug[product.slug as ProductSlug]
              : undefined
          }
        />
      ))}
    </div>
  );
}
