import * as React from "react";
import { cn } from "../../lib/cn";
import { BrandBubble } from "../BrandBubble";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  mascot,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  mascot?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-card border border-dashed border-ink/15 bg-surface/70 px-6 py-10 text-center",
        className,
      )}
    >
      {mascot ? <BrandBubble message={mascot} size="sm" className="mb-4 justify-center" /> : null}
      {!mascot && icon ? (
        <div
          className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-well-gold text-ink"
          aria-hidden
        >
          {icon}
        </div>
      ) : null}
      <p className="text-base font-semibold tracking-tight text-ink">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
