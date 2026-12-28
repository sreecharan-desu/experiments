import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpIcon, GhostPill, PrimaryPill } from "@/components/pills";
import { cn } from "@/lib/cn";

export {
  StatusPill,
  Chevron,
  PrimaryPill,
  GhostPill,
  PageHero,
  MoreCue,
  ArrowIcon,
  ArrowUpIcon,
} from "@/components/pills";

export function Announcement({
  href,
  label,
  title,
}: {
  href: string;
  label: string;
  title: string;
}) {
  return (
    <Link
      href={href}
      className="group/trigger mx-auto inline-flex items-center gap-2.5 rounded-full border border-primary/[0.08] bg-card/60 py-1.5 pe-1.5 ps-2.5 backdrop-blur"
    >
      <span className="rounded-full bg-live px-2 py-0.5 text-[10px] font-medium tracking-wide text-ink">
        {label}
      </span>
      <span className="text-sm font-medium text-primary">{title}</span>
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/5 text-secondary transition-colors group-hover/trigger:text-primary">
        <ArrowUpIcon className="size-3.5" />
      </span>
    </Link>
  );
}

export function Faq({
  items,
  defaultOpen = 0,
}: {
  items: { q: string; a: ReactNode }[];
  defaultOpen?: number | null;
}) {
  return (
    <div className="divide-y divide-primary/10 border-y border-primary/10">
      {items.map((item, i) => (
        <details key={item.q} className="group px-1 py-4 sm:px-2 sm:py-6" open={i === defaultOpen}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[15px] text-primary sm:gap-6 sm:text-lg">
            {item.q}
            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-primary/10 text-secondary transition-transform duration-200 group-open:rotate-45 sm:size-8">
              +
            </span>
          </summary>
          <div className="mt-2.5 max-w-2xl text-pretty text-sm leading-relaxed text-secondary sm:mt-3 sm:text-base">
            {item.a}
          </div>
        </details>
      ))}
    </div>
  );
}

export function ClosingCta({
  eyebrow = "Next step",
  title,
  mute,
  dek,
  primary,
  secondary,
  align = "start",
}: {
  eyebrow?: string;
  title: string;
  mute?: string;
  dek: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  align?: "start" | "center";
}) {
  return (
    <section
      className={cn(
        "mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-28",
        align === "center" && "text-center",
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-secondary">
        <span className="mr-2 inline-block size-1.5 translate-y-[-1px] bg-accent" />
        {eyebrow}
      </p>
      <h2
        className={cn(
          "font-display mt-3 max-w-3xl text-3xl tracking-tight text-primary sm:mt-4 sm:text-4xl lg:text-5xl",
          align === "center" && "mx-auto",
        )}
      >
        <span className="block">{title}</span>
        {mute ? <span className="mt-1 block font-normal text-secondary">{mute}</span> : null}
      </h2>
      <p
        className={cn(
          "mt-3 max-w-xl text-pretty text-base text-secondary sm:mt-4 sm:text-lg",
          align === "center" && "mx-auto",
        )}
      >
        {dek}
      </p>
      <div
        className={cn(
          "mt-8 flex flex-wrap gap-3",
          align === "center" && "justify-center",
        )}
      >
        <PrimaryPill href={primary.href}>{primary.label}</PrimaryPill>
        {secondary ? <GhostPill href={secondary.href}>{secondary.label}</GhostPill> : null}
      </div>
    </section>
  );
}

export function Steps({
  items,
}: {
  items: { n: string; title: string; body: string }[];
}) {
  return (
    <ol className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.n}>
          <p className="font-display text-2xl tracking-tight text-primary/40">{item.n}</p>
          <h3 className="font-display mt-3 text-xl tracking-tight text-primary">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
        </li>
      ))}
    </ol>
  );
}
