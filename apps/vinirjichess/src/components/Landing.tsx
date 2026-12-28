"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FlaskConical,
  Puzzle,
  Swords,
  Trophy,
} from "lucide-react";
import { HomeClocks } from "@/components/home/HomeClocks";
import { HomeDashboard } from "@/components/home/HomeDashboard";
import { HomePromos } from "@/components/home/HomePromos";
import { SiteFooter } from "@/components/SiteFooter";
import { HomeTactic } from "@/components/home/HomeTactic";
import { useAuth } from "@/context/AuthContext";

const MODULES = [
  {
    href: "/play/computer",
    title: "Vs computer",
    blurb: "Practice with adjustable strength and clocks.",
    icon: Swords,
  },
  {
    href: "/puzzles",
    title: "Tactics",
    blurb: "Daily puzzles, storm, and training sets.",
    icon: Puzzle,
  },
  {
    href: "/learn",
    title: "Lessons",
    blurb: "Short drills for students and coaches.",
    icon: BookOpen,
  },
  {
    href: "/lab",
    title: "Training lab",
    blurb: "Coordinates, mates, and focused tools.",
    icon: FlaskConical,
  },
  {
    href: "/play/analysis",
    title: "Analysis",
    blurb: "Board and engine for post-game review.",
    icon: Trophy,
  },
] as const;

export default function Landing() {
  const { demoMode } = useAuth();

  return (
    <div className="flex min-h-[calc(100dvh-var(--nav-h))] flex-col">
      <section className="border-b border-ink/10 bg-surface">
        <div className="mx-auto grid w-full max-w-6xl lg:grid-cols-2">
          <div className="flex flex-col justify-center gap-6 border-b border-ink/10 px-6 py-12 sm:px-10 sm:py-16 lg:border-b-0 lg:border-r lg:min-h-[26rem]">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                Vinirji · Chess
              </p>
              <h1 className="mt-3 max-w-md text-[1.75rem] font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                Chess training for your product.
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-[15px]">
                A clean module for play, puzzles, and lessons — ready to demo without login, ready to embed later.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/play/computer"
                className="inline-flex h-9 items-center gap-2 rounded-control bg-brand px-3.5 text-sm font-medium text-brand-ink hover:bg-brand-hover"
              >
                Start playing
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
              <Link
                href="/puzzles"
                className="inline-flex h-9 items-center rounded-control border border-ink/15 bg-surface px-3.5 text-sm font-medium text-ink hover:bg-canvas-soft"
              >
                Browse tactics
              </Link>
              {demoMode ? (
                <span className="inline-flex h-9 items-center rounded-control border border-ink/10 bg-canvas-soft px-3 text-xs font-medium text-muted">
                  Demo · guest session
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
              Modules
            </p>
            <ul className="overflow-hidden rounded-control border border-ink/10">
              {MODULES.map((m, i) => {
                const Icon = m.icon;
                return (
                  <li key={m.href} className={i > 0 ? "border-t border-ink/10" : ""}>
                    <Link
                      href={m.href}
                      className="flex items-center gap-3 bg-surface px-3.5 py-3 transition-colors hover:bg-canvas-soft"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-ink/10 bg-canvas-soft text-brand">
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-ink">{m.title}</span>
                        <span className="block text-xs text-muted">{m.blurb}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-8">
        <HomePromos />
        <div className="grid gap-4 md:grid-cols-2">
          <HomeClocks />
          <HomeTactic />
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
