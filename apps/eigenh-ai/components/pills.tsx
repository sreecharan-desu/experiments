import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function Chevron({ className }: { className?: string }) {
  return <ChevronRight aria-hidden className={cn("size-3.5", className)} strokeWidth={1.75} />;
}

export function ChevronDownIcon({ className }: { className?: string }) {
  return <ChevronDown aria-hidden className={cn("size-3.5", className)} strokeWidth={1.75} />;
}

export function ArrowIcon({ className }: { className?: string }) {
  return <ArrowRight aria-hidden className={cn("size-3.5", className)} strokeWidth={1.75} />;
}

export function ArrowUpIcon({ className }: { className?: string }) {
  return <ArrowUpRight aria-hidden className={cn("size-3.5", className)} strokeWidth={1.75} />;
}

export function MoreCue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "mt-4 inline-flex items-center gap-1.5 text-sm text-primary/50 transition-colors duration-150 group-hover:text-primary",
        className,
      )}
    >
      {children}
      <ArrowIcon />
    </span>
  );
}

export function SplitCta({
  href,
  label,
  invert,
}: {
  href: string;
  label: string;
  invert?: boolean;
}) {
  return (
    <div className={cn("flex h-9 items-stretch rounded-full", invert ? "bg-white" : "bg-primary")}>
      <Link
        href={href}
        className={cn(
          "rounded-l-full py-2 pl-4 pr-3 text-sm font-medium transition-colors",
          invert
            ? "text-[#042C53] hover:bg-black/[0.04]"
            : "text-background hover:bg-foreground/10",
        )}
      >
        {label}
      </Link>
      <Link
        href={href}
        aria-label={`${label} (continue)`}
        className={cn(
          "flex items-center rounded-r-full pl-2 pr-3",
          invert ? "text-[#042C53]" : "text-background",
        )}
      >
        <Chevron />
      </Link>
    </div>
  );
}

export function StatusPill({
  status,
}: {
  status: "live" | "planned" | "coming" | "sandbox";
}) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-live/30 bg-live/10 px-2 py-0.5 text-[11px] font-medium text-live">
        <span className="size-1.5 animate-pulse rounded-full bg-live" />
        Live
      </span>
    );
  }
  const label =
    status === "sandbox" ? "Sandbox" : status === "coming" ? "Coming soon" : "Planned";
  return (
    <span className="inline-flex items-center rounded-full border border-primary/10 px-2 py-0.5 text-[11px] font-medium text-secondary">
      {label}
    </span>
  );
}

export function PrimaryPill({
  href,
  children,
  className,
  external,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  external?: boolean;
}) {
  const cls = cn(
    "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-background transition-colors duration-150 hover:opacity-90 active:scale-[0.98]",
    className,
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

export function GhostPill({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "relative isolate inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04] active:scale-[0.98]",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function PageHero({
  eyebrow,
  title,
  dek,
  actions,
  variant = "page",
}: {
  eyebrow?: string;
  title: string;
  dek?: string;
  actions?: ReactNode;
  variant?: "page" | "display";
}) {
  return (
    <div className="max-w-3xl">
      {eyebrow ? (
        <p className="text-[13px] font-medium tracking-wide text-secondary">{eyebrow}</p>
      ) : null}
      <h1
        className={cn(
          "font-display tracking-tight text-primary text-balance leading-[1.05]",
          variant === "display"
            ? "mt-5 text-5xl sm:text-6xl lg:text-[4.25rem]"
            : "mt-3 text-4xl sm:text-5xl lg:text-6xl",
        )}
      >
        {title}
      </h1>
      {dek ? (
        <p
          className={cn(
            "max-w-xl text-pretty leading-relaxed text-secondary",
            variant === "display" ? "mt-6 text-lg sm:text-xl" : "mt-5 text-lg",
          )}
        >
          {dek}
        </p>
      ) : null}
      {actions ? (
        <div className={cn("flex flex-wrap items-center gap-3", variant === "display" ? "mt-9" : "mt-8")}>
          {actions}
        </div>
      ) : null}
    </div>
  );
}
