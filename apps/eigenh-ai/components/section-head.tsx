import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-secondary">
      <span className="mr-2 inline-block size-1.5 translate-y-[-1px] bg-accent" />
      {children}
    </p>
  );
}

export function SectionHead({
  label,
  title,
  mute,
  dek,
  align = "start",
}: {
  label: string;
  title: string;
  mute?: string;
  dek?: ReactNode;
  align?: "start" | "center";
}) {
  return (
    <div className={cn(align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl")}>
      <SectionLabel>{label}</SectionLabel>
      <h2 className="font-display mt-3 text-3xl font-medium tracking-tight text-primary sm:mt-4 sm:text-4xl lg:text-5xl">
        <span className="block">{title}</span>
        {mute ? <span className="mt-1 block font-normal text-secondary">{mute}</span> : null}
      </h2>
      {dek ? (
        <p
          className={cn(
            "mt-3 text-pretty text-base leading-relaxed text-secondary sm:mt-4 sm:text-lg",
            align === "center" && "mx-auto max-w-xl",
          )}
        >
          {dek}
        </p>
      ) : null}
    </div>
  );
}

export function Section({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-28", className)}>
      {children}
    </section>
  );
}
