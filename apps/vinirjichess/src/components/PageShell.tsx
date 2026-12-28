import * as React from "react";
import { cn } from "../lib/cn";
import { BrandBubble } from "./BrandBubble";

export function Container({
  className,
  size = "lg",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { size?: "sm" | "md" | "lg" | "xl" }) {
  const width = {
    sm: "max-w-2xl",
    md: "max-w-4xl",
    lg: "max-w-6xl",
    xl: "max-w-7xl",
  }[size];
  return <div className={cn("mx-auto w-full px-3 sm:px-6", width, className)} {...props} />;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3 py-6 sm:gap-4 sm:py-8", className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="text-eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-1.5 text-display text-3xl sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** Full-bleed centered state used for loading and auth screens. */
export function CenteredScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100dvh-var(--nav-h))] items-center justify-center px-4 py-10">
      {children}
    </div>
  );
}

/** Editorial empty/error state with the brand mark behind the copy. */
export function StatusScreen({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-[calc(100dvh-var(--nav-h))] flex-col items-center justify-center overflow-hidden px-4 py-12 text-center sm:py-16">
      <BrandBubble
        size="lg"
        className="relative z-[1] mb-6 justify-center"
        message={description}
      />
      <div className="relative z-[1] max-w-lg">
        <p className="text-eyebrow">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-5xl">{title}</h1>
        {children ? (
          <div className="mt-8 flex w-full max-w-sm flex-col items-stretch gap-2 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}
