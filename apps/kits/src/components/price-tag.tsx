import { cn } from "@/lib/utils";

type PriceTagProps = {
  displayPrice: string;
  compareAtPrice?: string | null;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  className?: string;
};

const sizes = {
  sm: "text-[20px]",
  md: "text-[32px]",
  lg: "text-[40px]",
} as const;

export function PriceTag({
  displayPrice,
  compareAtPrice,
  size = "md",
  inverted = false,
  className,
}: PriceTagProps) {
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-extrabold leading-none tracking-[-0.03em]",
          sizes[size],
          inverted
            ? "text-paper"
            : "text-ink"
        )}
      >
        {displayPrice}
      </span>
      {compareAtPrice && (
        <span
          className={cn(
            "text-[14px] font-medium line-through sm:text-[16px]",
            inverted ? "text-paper/45" : "text-muted-2"
          )}
        >
          {compareAtPrice}
        </span>
      )}
    </div>
  );
}
