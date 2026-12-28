"use client";

import { motion } from "framer-motion";
import { CardMeta, ShowcaseCard } from "@/components/showcase-card";
import {
  CallPreview,
  CoveragePreview,
  HandoffPreview,
  RecallPreview,
  SchedulePreview,
  VisibilityPreview,
} from "@/components/feature-previews";

const capabilities = [
  {
    title: "24/7 call answering",
    body: "Nights, weekends, and busy-hour overflow — patients reach the practice instead of voicemail.",
    badge: "Live",
    tone: "live" as const,
    preview: <CallPreview />,
  },
  {
    href: "/schedule",
    title: "Booked into your PMS",
    body: "Real provider availability, written back to your practice-management system.",
    badge: "via NexHealth",
    tone: "brand" as const,
    preview: <SchedulePreview />,
  },
  {
    title: "Recall that runs itself",
    body: "Missed calls, recall lists, and unconfirmed visits worked on your office's rules.",
    badge: "Live",
    tone: "live" as const,
    preview: <RecallPreview />,
  },
  {
    title: "Coverage prepared early",
    body: "Eligibility work done before the visit, with gaps flagged to staff.",
    badge: "Live",
    tone: "live" as const,
    preview: <CoveragePreview />,
    darkPreview: true,
  },
  {
    title: "Handoffs with context",
    body: "Urgent or complex cases reach your team with the transcript and next step attached.",
    badge: "Live",
    tone: "live" as const,
    preview: <HandoffPreview />,
  },
  {
    href: "/analytics",
    title: "See what moved",
    body: "Every call's intent, outcome, and follow-through, visible to the front desk.",
    badge: "Front-desk visibility",
    tone: "brand" as const,
    preview: <VisibilityPreview />,
    darkPreview: true,
  },
];

export function PlatformSection() {
  return (
    <section className="relative isolate">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-secondary">
            What the platform does
          </p>
          <h2 className="font-display mt-3 text-3xl font-medium tracking-tight text-primary sm:mt-4 sm:text-4xl lg:text-5xl">
            Continuous coverage, not just call answering.
          </h2>
        </motion.div>

        <div className="mt-8 grid gap-3 sm:mt-14 sm:gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {capabilities.map((item, i) => (
            <ShowcaseCard
              key={item.title}
              index={i}
              href={item.href}
              darkPreview={item.darkPreview}
              preview={item.preview}
              meta={<CardMeta tone={item.tone}>{item.badge}</CardMeta>}
              title={item.title}
              body={item.body}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
