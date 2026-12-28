import { LibraryUiPreview } from "@/components/library/library-ui-preview";
import { ResumeCardThumbnail } from "@/components/product/resume-card-thumbnail";
import type { ProductSlug } from "@/lib/constants";
import { cn } from "@/lib/utils";

type ProductCardPreviewProps = {
  slug: ProductSlug;
  className?: string;
};

export function ProductCardPreview({ slug, className }: ProductCardPreviewProps) {
  if (slug === "builder-os-v1") {
    return (
      <div className={cn("product-card-preview", className)} aria-hidden>
        <div className="product-card-preview-inner product-card-preview-inner--library">
          <LibraryUiPreview thumbnail />
        </div>
      </div>
    );
  }

  if (slug === "resume-builder") {
    return (
      <div className={cn("product-card-preview product-card-preview--resume", className)} aria-hidden>
        <ResumeCardThumbnail />
      </div>
    );
  }

  return null;
}
