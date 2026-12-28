import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function DotLabel({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "live" | "brand" | "coming" | "muted";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
        tone === "live" && "bg-live/15 text-success",
        tone === "brand" && "bg-accent/10 text-accent",
        tone === "coming" && "bg-primary/[0.06] text-secondary",
        tone === "muted" && "bg-primary/[0.05] text-secondary",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          tone === "live" && "bg-success",
          tone === "brand" && "bg-accent",
          tone === "coming" && "bg-secondary/50",
          tone === "muted" && "bg-secondary/40",
        )}
      />
      {children}
    </span>
  );
}

export function FeatureCard({
  href,
  preview,
  badge,
  title,
  body,
  darkPreview,
}: {
  href?: string;
  preview: ReactNode;
  badge: ReactNode;
  title: string;
  body: string;
  darkPreview?: boolean;
}) {
  const inner = (
    <>
      <div
        className={cn(
          "preview-stage relative min-h-[196px] overflow-hidden rounded-[20px] p-4 transition-transform duration-500 ease-out group-hover/feat:-translate-y-1",
          darkPreview ? "bg-[#042C53] text-[#F1EFE8]" : "bg-background",
        )}
      >
        {preview}
      </div>
      <div className="px-3 pt-5 text-left">
        {badge}
        <h3 className="font-display mt-3 text-xl tracking-tight text-primary">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-secondary">{body}</p>
      </div>
    </>
  );

  const className =
    "group/feat flex h-full flex-col rounded-[28px] border border-primary/[0.07] bg-card p-3 pb-6 shadow-[0_20px_50px_-42px_hsl(var(--ink)/0.5)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1.5 hover:border-primary/16 hover:shadow-[0_32px_72px_-38px_hsl(var(--ink)/0.48)]";

  if (href) {
    return (
      <Link href={href} className={className}>
        {inner}
      </Link>
    );
  }

  return <article className={className}>{inner}</article>;
}
