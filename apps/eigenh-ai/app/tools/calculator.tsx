"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PageHero, PrimaryPill } from "@/components/pills";
import { cn } from "@/lib/cn";

function usd(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

function Field({
  label,
  hint,
  suffix,
  prefix,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  hint: string;
  suffix?: string;
  prefix?: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-primary">{label}</span>
      <span className="mt-0.5 block text-xs text-secondary">{hint}</span>
      <div className="relative mt-2">
        {prefix ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-secondary">
            {prefix}
          </span>
        ) : null}
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          className={cn(
            "h-11 w-full rounded-lg border border-primary/15 bg-background text-sm text-primary",
            prefix ? "px-7" : "px-3",
            suffix ? "pr-10" : "",
          )}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-secondary">
            {suffix}
          </span>
        ) : null}
      </div>
    </label>
  );
}

export function ToolsCalculator() {
  const [mode, setMode] = useState<"inbound" | "followups">("inbound");
  const [calls, setCalls] = useState(40);
  const [missedPct, setMissedPct] = useState(33);
  const [value, setValue] = useState(4200);
  const [active, setActive] = useState(2000);
  const [openPct, setOpenPct] = useState(30);
  const [apptValue, setApptValue] = useState(400);

  const inbound = useMemo(() => {
    const missed = calls * (missedPct / 100);
    const lost = missed * value;
    const recovered = lost * 0.3;
    return { missed, lost, recovered };
  }, [calls, missedPct, value]);

  const followups = useMemo(() => {
    const open = active * (openPct / 100);
    const appts = open * 0.09;
    const production = appts * apptValue;
    const recalls = production * 0.52;
    const unfinished = production * 0.3;
    const react = production * 0.18;
    const confirm = production * 0.13;
    const tasks = open * 4;
    const hours = (tasks * 5) / 60;
    const staff = hours * 25;
    const impact = recalls + unfinished + react + confirm + staff;
    return { open, appts, production, recalls, unfinished, react, confirm, tasks, hours, staff, impact };
  }, [active, openPct, apptValue]);

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Free Practice Tool"
          title={
            mode === "inbound"
              ? "What could missed calls be costing your practice?"
              : "What is your follow-up opportunity worth?"
          }
        />
        <div
          className="mt-8 inline-flex rounded-full border border-primary/10 p-1"
          role="tablist"
          aria-label="Calculator mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "inbound"}
            onClick={() => setMode("inbound")}
            className={cn(
              "h-9 rounded-full px-4 text-sm font-medium",
              mode === "inbound" ? "bg-primary text-background" : "text-secondary hover:text-primary",
            )}
          >
            Inbound
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "followups"}
            onClick={() => setMode("followups")}
            className={cn(
              "h-9 rounded-full px-4 text-sm font-medium",
              mode === "followups" ? "bg-primary text-background" : "text-secondary hover:text-primary",
            )}
          >
            Follow-ups
          </button>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          {mode === "inbound" ? (
            <fieldset aria-label="Inbound inputs" className="space-y-5">
              <Field
                label="New patient calls / month"
                hint="Inbound new-patient inquiries"
                value={calls}
                onChange={setCalls}
                min={0}
                step={1}
              />
              <Field
                label="% missed"
                hint="Industry avg. ~33%"
                suffix="%"
                value={missedPct}
                onChange={setMissedPct}
                min={0}
                max={100}
                step={1}
              />
              <Field
                label="New patient value"
                hint="First-year value of a new patient"
                prefix="$"
                value={value}
                onChange={setValue}
                min={0}
                step={50}
              />
            </fieldset>
          ) : (
            <fieldset className="space-y-5">
              <Field
                label="Active patients"
                hint="Patients seen in the last ~18 months"
                value={active}
                onChange={setActive}
                min={0}
                step={10}
              />
              <Field
                label="% with open opportunity"
                hint="Overdue recall, unfinished care, or lapsed"
                suffix="%"
                value={openPct}
                onChange={setOpenPct}
                min={0}
                max={100}
                step={1}
              />
              <Field
                label="Avg completed appointment value"
                hint="Blended value of a completed visit"
                prefix="$"
                value={apptValue}
                onChange={setApptValue}
                min={0}
                step={10}
              />
            </fieldset>
          )}

          <div className="rounded-2xl border border-primary/[0.06] bg-card p-6">
            {mode === "inbound" ? (
              <>
                <p className="text-[13px] font-medium text-secondary">
                  Estimated missed-call opportunity
                </p>
                <p className="font-display mt-3 text-4xl tracking-tight text-primary">
                  ~{usd(inbound.lost)} / month
                </p>
                <p className="mt-3 text-sm leading-relaxed text-secondary">
                  A 30% recovery scenario at these inputs equals {usd(inbound.recovered)}/month. This
                  is an illustration, not a performance claim.
                </p>
                <div className="mt-6">
                  <PrimaryPill href="/book-demo">Book a free demo</PrimaryPill>
                </div>
              </>
            ) : (
              <>
                <p className="text-[13px] font-medium text-secondary">
                  Illustrative monthly opportunity
                </p>
                <p className="font-display mt-3 text-4xl tracking-tight text-primary">
                  ~{usd(followups.impact)} / month
                </p>
                <p className="mt-3 text-sm leading-relaxed text-secondary">
                  Across recovered production, protected scheduled visits, and staff phone time saved.
                </p>
                <p className="mt-4 text-sm text-secondary">
                  ≈ {Math.round(followups.appts)} appointments recovered · ≈{" "}
                  {Math.round(followups.tasks)} follow-up call tasks automated · ≈{" "}
                  {Math.round(followups.hours)} staff hours saved.
                </p>
                <dl className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-secondary">Patient recalls</dt>
                    <dd className="text-primary">{usd(followups.recalls)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-secondary">Patient reactivations</dt>
                    <dd className="text-primary">{usd(followups.react)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-secondary">Unfinished-care follow-up</dt>
                    <dd className="text-primary">{usd(followups.unfinished)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-secondary">Confirmations & reminders</dt>
                    <dd className="text-primary">{usd(followups.confirm)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-secondary">Staff phone-time savings</dt>
                    <dd className="text-primary">{usd(followups.staff)}</dd>
                  </div>
                </dl>
                <div className="mt-6">
                  <PrimaryPill href="/book-demo">See what EigenH AI could recover</PrimaryPill>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-3xl tracking-tight text-primary">How we calculate this</h2>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">
          <span className="font-medium text-primary">Inbound.</span> Missed calls / month =
          new-patient calls × % missed. Lost revenue = missed calls × new-patient value. We estimate
          EigenH AI recovers ~30% of that by answering after-hours, overflow, and missed calls.
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">
          <span className="font-medium text-primary">Follow-ups.</span> Open-opportunity patients =
          active patients × % with open opportunity. We assume ~9% are recovered per month at your
          average appointment value (split across recalls, reactivations, and unfinished-care
          follow-up), add a ~13% uplift for confirmations & reminders that protect scheduled visits,
          and value staff phone time at ~$25/hour (≈ 5 minutes per follow-up task).
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">
          <span className="font-medium text-primary">Planning estimates only.</span> These assumptions
          do not predict EigenH AI performance, realized revenue, or staff savings, and they are not
          a quote. Adjust the visible inputs to match your practice before using the result.
        </p>
        <Link
          href="/tools/recall-backlog"
          className="mt-10 block max-w-xl rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
        >
          <p className="text-[13px] font-medium text-secondary">Also free</p>
          <h3 className="font-display mt-2 text-xl tracking-tight text-primary">
            Recall backlog value calculator
          </h3>
          <p className="mt-2 text-sm text-secondary">
            Size the overdue list you already have, and how long it takes to work it.
          </p>
        </Link>
      </section>
    </>
  );
}
