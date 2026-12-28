"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpen, Monitor, Zap } from "lucide-react";

export function HomePromos() {
  return (
    <section aria-label="Quick starts">
      <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
        Quick starts
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        <PromoCard
          href="/play/computer"
          title="Vs computer"
          text="Pick a strength and play a full game."
          cta="Play"
          art={<Monitor className="h-4 w-4" aria-hidden />}
        />
        <PromoCard
          href="/puzzles/storm"
          title="Puzzle storm"
          text="Short timed set — build a streak."
          cta="Train"
          art={<Zap className="h-4 w-4" aria-hidden />}
        />
        <PromoCard
          href="/learn"
          title="Lessons"
          text="Bite-size boards for class and homework."
          cta="Learn"
          art={<BookOpen className="h-4 w-4" aria-hidden />}
        />
      </ul>
    </section>
  );
}

function PromoCard({
  href,
  title,
  text,
  cta,
  art,
}: {
  href: string;
  title: string;
  text: string;
  cta: string;
  art: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-full flex-col rounded-control border border-ink/10 bg-surface p-4 transition-colors hover:border-ink/20 hover:bg-canvas-soft"
      >
        <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-control border border-ink/10 bg-canvas-soft text-brand">
          {art}
        </div>
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-1 flex-1 text-xs leading-relaxed text-muted">{text}</p>
        <span className="mt-3 text-xs font-medium text-brand">{cta}</span>
      </Link>
    </li>
  );
}
