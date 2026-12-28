"use client";

import { ChevronRight } from "@/components/icons";
import { ownsAllCourses, useOwnedCourses } from "@/components/owned-courses";
import { LiquidButton } from "@/components/ui/liquid-glass-button";

export function EnrollCta({
  className,
  enrollLabel = "Enroll now",
  size = "lg",
  variant = "primary",
}: {
  className?: string;
  enrollLabel?: string;
  size?: "default" | "sm" | "md" | "lg" | "xl" | "xxl";
  variant?: "default" | "primary" | "cool" | "outline" | "secondary" | "ghost";
}) {
  const owned = useOwnedCourses();

  if (ownsAllCourses(owned)) {
    return (
      <LiquidButton href="/learn" variant={variant} size={size} className={className}>
        Continue learning
        <ChevronRight className="size-3.5 shrink-0" />
      </LiquidButton>
    );
  }

  return (
    <LiquidButton href="/checkout" variant={variant} size={size} className={className}>
      {enrollLabel}
    </LiquidButton>
  );
}
