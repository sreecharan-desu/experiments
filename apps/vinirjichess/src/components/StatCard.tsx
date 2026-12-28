import * as React from "react";
import { cn } from "../lib/cn";

export default function StatCard({
  label,
  value,
  subtitle,
  icon,
  highlight = false,
  delta,
}: {
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  highlight?: boolean;
  delta?: number;
}) {
  return (
    <div
      className={cn(
        "rounded-card border border-ink/10 p-4",
        highlight ? "bg-brand/40" : "bg-surface",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={cn("text-eyebrow", highlight ? "text-ink/70" : "text-muted")}>{label}</p>
        {icon ? (
          <span className={cn(highlight ? "text-ink" : "text-faint")} aria-hidden>
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-mono text-3xl font-bold tabular leading-none">{value}</p>
      {delta !== undefined ? (
        <p
          className={cn(
            "mt-1.5 font-mono text-xs font-bold tabular",
            delta > 0 ? "text-success" : delta < 0 ? "text-danger" : "text-muted",
          )}
        >
          {delta > 0 ? "+" : ""}
          {delta} this month
        </p>
      ) : subtitle ? (
        <p className={cn("mt-1.5 text-xs", highlight ? "text-ink/60" : "text-muted")}>{subtitle}</p>
      ) : null}
    </div>
  );
}
