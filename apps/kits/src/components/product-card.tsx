import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { ProductCardPreview } from "@/components/product-card-preview";
import type { CatalogProduct, ProductSlug } from "@/lib/constants";
import type { ProductPricing } from "@/lib/launch";
import {
  getProductAppPath,
  getProductMarketingPath,
} from "@/lib/product-access";
import { PriceTag } from "@/components/price-tag";

type ProductCardProps = {
  product: CatalogProduct;
  featured?: boolean;
  owned?: boolean;
  pricing?: ProductPricing;
};

export function ProductCard({
  product,
  featured = false,
  owned = false,
  pricing,
}: ProductCardProps) {
  const isLive = product.status === "live";
  const slug = product.slug as ProductSlug;
  const href = isLive
    ? owned
      ? getProductAppPath(slug)
      : getProductMarketingPath(slug)
    : undefined;
  const showPreview = isLive && (slug === "builder-os-v1" || slug === "resume-builder");

  const inner = (
    <article
      className={`feature-card feature-card--paper gp-lift flex h-full flex-col overflow-hidden p-0 ${
        featured ? "lg:min-h-[380px]" : ""
      } ${!isLive ? "opacity-90" : ""}`}
    >
      {showPreview && <ProductCardPreview slug={slug} />}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="chip">{product.category}</span>
          {owned ? (
            <span className="chip border-positive/30 bg-positive-bg text-positive">
              Owned
            </span>
          ) : isLive ? (
            <span className="chip border-positive/30 bg-positive-bg text-positive">
              Live
            </span>
          ) : (
            <span className="chip text-muted-2">
              <Clock className="h-3 w-3" strokeWidth={1.75} />
              {product.eta ?? "Soon"}
            </span>
          )}
        </div>

        <h3 className="mt-3 text-[17px] font-extrabold tracking-tight text-ink">
          {product.name}
        </h3>
        <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-muted">
          {product.tagline}
        </p>

        {product.highlights && (
          <ul className="mt-4 space-y-1.5 border-t border-line pt-4">
            {product.highlights.map((h) => (
              <li
                key={h}
                className="flex items-center gap-2 text-[12px] text-muted"
              >
                <span className="h-1 w-1 rounded-full bg-ink/30" />
                {h}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          {owned ? (
            <span className="text-[13px] font-medium text-positive">Purchased</span>
          ) : isLive && (pricing?.displayPrice ?? product.displayPrice) ? (
            <PriceTag
              displayPrice={pricing?.displayPrice ?? product.displayPrice!}
              compareAtPrice={pricing?.compareAtPrice}
              size="sm"
            />
          ) : (
            <span className="text-[13px] font-medium text-muted-2">
              Not available yet
            </span>
          )}
          {isLive ? (
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-ink">
              {owned ? "Open" : "View"}
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          ) : (
            <span className="text-[12px] text-muted-2">Notify me later</span>
          )}
        </div>
      </div>
    </article>
  );

  if (href) {
    return (
      <Link href={href} className="group block h-full outline-none">
        {inner}
      </Link>
    );
  }

  return inner;
}
