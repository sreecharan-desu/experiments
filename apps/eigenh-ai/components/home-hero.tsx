"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowIcon } from "@/components/pills";
import {
  CallIllustration,
  ScheduleIllustration,
  RecallIllustration,
  CoverageIllustration,
} from "@/components/hero-illustrations";
import { CardMeta } from "@/components/showcase-card";
import { Avery } from "@/components/avery";

const FEATURES = [
  {
    tag: "Live",
    live: true,
    title: "24/7 call answering",
    desc: "Nights, weekends, and busy-hour overflow — patients reach the practice instead of voicemail.",
    illustration: <CallIllustration />,
    href: "/agents/appointment-agent",
  },
  {
    tag: "via NexHealth",
    live: false,
    title: "Booked into your PMS",
    desc: "Real provider availability, written back to your practice-management system.",
    illustration: <ScheduleIllustration />,
    href: "/schedule",
  },
  {
    tag: "Live",
    live: true,
    title: "Recall that runs itself",
    desc: "Missed calls, recall lists, and unconfirmed visits worked on your office's rules.",
    illustration: <RecallIllustration />,
    href: "/agents/follow-up-agent",
  },
  {
    tag: "Live",
    live: true,
    title: "Coverage prepared early",
    desc: "Eligibility work done before the visit, with gaps flagged to staff.",
    illustration: <CoverageIllustration />,
    href: "/agents/insurance-agent",
  },
] as const;

export function HomeHero() {
  return (
    <section className="relative isolate -mt-16 w-full overflow-hidden bg-background">
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-24 sm:px-6 sm:pb-20 sm:pt-28 md:pb-28 md:pt-32">
        <div className="mx-auto mb-10 flex max-w-5xl flex-col items-center text-center sm:mb-16 md:mb-20">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Link
              href="/specialties/dental"
              className="group/live inline-flex max-w-full items-center gap-x-2.5 text-[12px] leading-snug text-primary/70 transition-colors duration-150 hover:text-primary sm:gap-x-3 sm:text-[13px] sm:leading-none"
            >
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-success sm:text-[11px]">
                <span className="size-1.5 rounded-full bg-live" />
                LIVE
              </span>
              <span aria-hidden className="hidden h-3 w-px shrink-0 bg-primary/15 sm:block" />
              <span className="min-w-0 text-left font-medium tracking-[-0.01em] sm:truncate sm:text-center">
                DENTAL IS LIVE NOW — SEE IT FOR YOUR PRACTICE
              </span>
              <ArrowIcon className="size-3.5 shrink-0 text-primary/30 transition-[color,transform] duration-150 group-hover/live:translate-x-0.5 group-hover/live:text-primary" />
            </Link>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="font-display mt-6 max-w-5xl text-balance text-[clamp(2.1rem,8vw,4.75rem)] font-medium leading-[1.05] tracking-[-0.04em] text-primary sm:mt-8 sm:leading-[1.02]"
          >
            The Healthcare AI Agent
            <span className="mt-1 block text-secondary">Operating System.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.2 }}
            className="mt-4 max-w-2xl text-pretty text-[15px] leading-relaxed text-secondary sm:mt-6 sm:text-base md:text-lg"
          >
            AI agents that answer patient calls around the clock, schedule into your
            practice-management system, and hand the complex cases to your team.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="mt-7 flex w-full max-w-sm flex-col items-stretch gap-2.5 sm:mt-9 sm:max-w-none sm:w-auto sm:flex-row sm:items-center sm:gap-3"
          >
            <Link
              href="/book-demo"
              className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-background transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              Book a demo
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-primary/20 px-6 text-sm font-medium text-primary transition-colors duration-150 hover:bg-primary/[0.03]"
            >
              See it live
              <ArrowIcon className="size-3.5" />
            </Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-4 max-w-xs text-center text-[13px] leading-relaxed text-secondary sm:mt-5 sm:max-w-none sm:text-sm"
          >
            <Link
              href="/company/trust"
              className="underline decoration-primary/15 underline-offset-4 transition-colors hover:decoration-primary"
            >
              HIPAA Compliant
            </Link>
            <span className="mx-2 text-primary/20">·</span>
            Every call captured with intent, outcome, and next step.
          </motion.p>
        </div>

        {/* Avery stays desktop — mobile meets Avery above the footer */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.45 }}
          className="relative mx-auto mb-10 hidden h-[260px] w-full max-w-3xl items-end justify-center sm:mb-10 sm:flex md:h-[300px]"
        >
          <Avery size="hero" className="translate-y-[12%]" />
        </motion.div>

        {/* Mobile: dense text rows. Desktop: illustrated cards. */}
        <div className="md:hidden">
          <div className="overflow-hidden rounded-2xl border border-primary/[0.06] bg-card">
            {FEATURES.map((f) => (
              <Link
                key={f.title}
                href={f.href}
                className="flex items-center justify-between gap-3 border-b border-primary/[0.05] px-4 py-3.5 last:border-0 active:bg-primary/[0.02]"
              >
                <div className="min-w-0 text-left">
                  <CardMeta tone={f.live ? "live" : "brand"}>{f.tag}</CardMeta>
                  <p className="mt-1 text-[15px] font-medium tracking-tight text-primary">
                    {f.title}
                  </p>
                </div>
                <ArrowIcon className="size-4 shrink-0 text-primary/30" />
              </Link>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="hidden grid-cols-1 gap-4 sm:grid-cols-2 md:grid lg:grid-cols-4"
        >
          {FEATURES.map((f) => (
            <Link
              key={f.title}
              href={f.href}
              className="group/card flex flex-col overflow-hidden rounded-2xl border border-primary/[0.06] bg-card transition-[border-color,background-color] duration-300 hover:border-primary/18 hover:bg-primary/[0.015]"
            >
              <div className="overflow-hidden bg-background p-4">
                <div className="origin-center transition-transform duration-500 ease-out group-hover/card:scale-[1.015]">
                  {f.illustration}
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2 border-t border-primary/[0.05] p-5 text-left">
                <CardMeta tone={f.live ? "live" : "brand"}>{f.tag}</CardMeta>
                <h3 className="font-display text-[15px] font-medium tracking-tight text-primary">
                  {f.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-secondary">{f.desc}</p>
                <span className="mt-auto pt-3 text-sm text-secondary transition-colors duration-150 group-hover/card:text-primary">
                  Explore
                  <span className="ml-1 inline-block transition-transform duration-150 group-hover/card:translate-x-0.5">
                    →
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
