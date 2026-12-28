import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

type CatalogLinkProps = {
  className?: string;
  variant?: "nav" | "ghost" | "inline" | "footer";
  showLabel?: boolean;
};

export function CatalogLink({
  className,
  variant = "nav",
  showLabel = true,
}: CatalogLinkProps) {
  const icon = (
    <LayoutGrid
      className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5"
      strokeWidth={2}
    />
  );

  if (variant === "ghost") {
    return (
      <Link href="/products" className={cn("library-ghost-btn", className)}>
        {icon}
        {showLabel && "Catalog"}
      </Link>
    );
  }

  if (variant === "inline") {
    return (
      <Link
        href="/products"
        className={cn(
          "inline-flex items-center gap-1.5 text-muted transition-colors hover:text-ink",
          className
        )}
      >
        <span className="inline-flex size-6 items-center justify-center rounded-md border border-line bg-surface text-ink-soft">
          {icon}
        </span>
        {showLabel && <span>Catalog</span>}
      </Link>
    );
  }

  if (variant === "footer") {
    return (
      <Link href="/products" className={cn("footer-link", className)}>
        {icon}
        Catalog
      </Link>
    );
  }

  return (
    <Link href="/products" className={cn("nav-catalog", className)} aria-label="Catalog">
      <span className="nav-catalog-icon">{icon}</span>
      {showLabel && <span className="nav-catalog-label hidden sm:inline">Catalog</span>}
    </Link>
  );
}
