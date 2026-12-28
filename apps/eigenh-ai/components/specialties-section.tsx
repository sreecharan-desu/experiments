"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowIcon } from "@/components/pills";
import { CardMeta, ShowcaseCard } from "@/components/showcase-card";
import { cn } from "@/lib/cn";

const specialties = [
  {
    href: "/specialties/dental",
    name: "Dental",
    body: "Booked under your provider and operatory rules, then written into Open Dental, Dentrix, Eaglesoft, and Curve Dental via NexHealth.",
    status: "live" as const,
    kind: "dental" as const,
  },
  {
    name: "Ophthalmology",
    body: "High throughput and annual recalls, where a missed call is a missed exam.",
    status: "coming" as const,
    kind: "quiet" as const,
    motif: "recall" as const,
  },
  {
    name: "Nephrology",
    body: "Recurring dialysis and lab visits that need frequent, reliable follow-up and reminders.",
    status: "planned" as const,
    kind: "quiet" as const,
    motif: "cycle" as const,
  },
  {
    name: "Medspa",
    body: "High-value consultations and recurring treatment series, where a no-show costs real revenue.",
    status: "planned" as const,
    kind: "quiet" as const,
    motif: "series" as const,
  },
  {
    name: "Dermatology",
    body: "Cosmetic and medical demand arriving together, with cancellations that need filling fast.",
    status: "planned" as const,
    kind: "quiet" as const,
    motif: "fill" as const,
  },
  {
    name: "Primary Care",
    body: "Steady inbound and preventive recall across a broad patient panel.",
    status: "planned" as const,
    kind: "quiet" as const,
    motif: "panel" as const,
  },
];

function statusMeta(status: "live" | "coming" | "planned") {
  if (status === "live") return <CardMeta tone="live">Live</CardMeta>;
  if (status === "coming") return <CardMeta tone="muted">Coming soon</CardMeta>;
  return <CardMeta tone="muted">Planned</CardMeta>;
}

export function SpecialtiesSection() {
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
            Specialties
          </p>
          <h2 className="font-display mt-3 text-3xl font-medium tracking-tight text-primary sm:mt-4 sm:text-4xl lg:text-5xl">
            Built for your specialty.
          </h2>
          <p className="mt-3 max-w-2xl text-pretty text-base leading-relaxed text-secondary sm:mt-4 sm:text-lg">
            Dental is live today. More specialties are on the way — each with workflows tuned to how
            that practice runs.
          </p>
        </motion.div>

        {/* Mobile: dense status list */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-primary/[0.06] bg-card md:hidden">
          {specialties.map((item) => {
            const row = (
              <>
                <div className="min-w-0">
                  {statusMeta(item.status)}
                  <p className="mt-1 text-[15px] font-medium tracking-tight text-primary">
                    {item.name}
                  </p>
                </div>
                {item.href ? (
                  <ArrowIcon className="size-4 shrink-0 text-primary/30" />
                ) : null}
              </>
            );
            const className =
              "flex items-center justify-between gap-3 border-b border-primary/[0.05] px-4 py-3.5 last:border-0";
            return item.href ? (
              <Link
                key={item.name}
                href={item.href}
                className={`${className} active:bg-primary/[0.02]`}
              >
                {row}
              </Link>
            ) : (
              <div key={item.name} className={className}>
                {row}
              </div>
            );
          })}
        </div>

        {/* Desktop: illustrated cards */}
        <div className="mt-14 hidden gap-4 sm:grid-cols-2 md:grid xl:grid-cols-3">
          {specialties.map((item, i) => (
            <ShowcaseCard
              key={item.name}
              index={i}
              href={item.href}
              meta={statusMeta(item.status)}
              title={item.name}
              body={item.body}
              preview={
                item.kind === "dental" ? (
                  <DentalStage />
                ) : (
                  <QuietStage name={item.name} motif={item.motif} />
                )
              }
            />
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 }}
          className="mt-6 text-sm text-secondary sm:mt-10"
        >
          Don&apos;t see your specialty?{" "}
          <Link href="/book-demo" className="text-primary hover:underline">
            EigenH AI adapts to your workflows — book a demo.
          </Link>
        </motion.p>
      </div>
    </section>
  );
}

function DentalStage() {
  const systems = ["Open Dental", "Dentrix", "Eaglesoft", "Curve Dental"];
  return (
    <div className="flex h-full min-h-[148px] flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">Dental</p>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-success">
          <span className="size-1.5 rounded-full bg-live" />
          Live specialty
        </span>
      </div>
      <div className="mt-8 flex flex-wrap gap-1.5">
        {systems.map((name, i) => (
          <motion.span
            key={name}
            initial={{ opacity: 0, y: 6 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 + i * 0.06 }}
            className="rounded-full border border-primary/10 bg-card px-2.5 py-1 text-[11px] text-primary"
          >
            {name}
          </motion.span>
        ))}
      </div>
      <div className="mt-5 h-px bg-primary/10" />
    </div>
  );
}

function QuietStage({
  name,
  motif,
}: {
  name: string;
  motif: "recall" | "cycle" | "series" | "fill" | "panel";
}) {
  return (
    <div className="flex h-full min-h-[148px] flex-col justify-between">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">{name}</p>
      <div className="flex flex-1 items-center justify-center py-3">
        {motif === "recall" && <RecallMotif />}
        {motif === "cycle" && <CycleMotif />}
        {motif === "series" && <SeriesMotif />}
        {motif === "fill" && <FillMotif />}
        {motif === "panel" && <PanelMotif />}
      </div>
    </div>
  );
}

function RecallMotif() {
  return (
    <div className="flex w-full max-w-[200px] flex-col gap-2.5">
      {[0.92, 0.68, 0.44].map((w, i) => (
        <div key={i} className="h-1.5 overflow-hidden rounded-full bg-primary/[0.08]">
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: `${w * 100}%` }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.15 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "h-full rounded-full",
              i === 0 ? "bg-primary/50" : i === 1 ? "bg-primary/30" : "bg-primary/18",
            )}
          />
        </div>
      ))}
    </div>
  );
}

function CycleMotif() {
  return (
    <div className="relative grid size-16 place-items-center">
      <span className="absolute inset-0 rounded-full border border-dashed border-primary/20" />
      <span className="absolute inset-2.5 rounded-full border border-primary/10" />
      <span className="size-1.5 rounded-full bg-primary/35" />
    </div>
  );
}

function SeriesMotif() {
  return (
    <div className="flex h-14 items-end gap-2">
      {[24, 40, 30, 50, 36].map((h, i) => (
        <motion.span
          key={i}
          initial={{ height: 6, opacity: 0.35 }}
          whileInView={{ height: h, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="w-2.5 rounded-t-sm bg-primary/25"
        />
      ))}
    </div>
  );
}

function FillMotif() {
  return (
    <div className="grid w-full max-w-[168px] grid-cols-4 gap-1.5">
      {Array.from({ length: 8 }, (_, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0.2 }}
          whileInView={{ opacity: i < 5 ? 1 : 0.35 }}
          viewport={{ once: true }}
          transition={{ delay: 0.06 + i * 0.04 }}
          className={cn(
            "h-6 rounded-md",
            i < 5 ? "bg-primary/22" : "border border-dashed border-primary/15",
          )}
        />
      ))}
    </div>
  );
}

function PanelMotif() {
  return (
    <div className="flex w-full max-w-[200px] flex-col gap-2">
      {[0.95, 0.72, 0.55].map((w, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -8 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 + i * 0.08 }}
          className="flex items-center gap-2.5 rounded-lg border border-primary/[0.06] bg-card px-2.5 py-2"
        >
          <span className="size-1.5 shrink-0 rounded-full bg-primary/25" />
          <span className="h-1 rounded-full bg-primary/10" style={{ width: `${w * 100}%` }} />
        </motion.div>
      ))}
    </div>
  );
}
