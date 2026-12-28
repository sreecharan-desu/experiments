import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

const badge = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-control border px-2.5 py-0.5 text-[11px] font-medium",
  {
    variants: {
      tone: {
        neutral: "border-ink/10 bg-surface-sunken text-muted",
        brand: "border-transparent bg-brand text-brand-ink",
        ink: "border-transparent bg-ink text-brand",
        success: "border-success/20 bg-success-tint text-success",
        danger: "border-danger/20 bg-danger-tint text-danger",
        warning: "border-warning/20 bg-warning-tint text-warning",
        info: "border-info/20 bg-info-tint text-info",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badge> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}
