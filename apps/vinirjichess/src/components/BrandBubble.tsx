"use client";

import { cn } from "@/lib/cn";

/** Neutral text callout (no mascot art). */
export function BrandBubble({
  message,
  className,
  size = "md",
}: {
  message: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <div
      className={cn(
        "rounded-md border border-brand/20 bg-brand-tint px-3 py-2 text-left text-sm font-medium text-ink",
        size === "sm" && "text-xs",
        size === "lg" && "text-base px-4 py-3",
        className,
      )}
    >
      {message}
    </div>
  );
}
