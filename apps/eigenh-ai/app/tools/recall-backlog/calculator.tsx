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
  prefix,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  hint: string;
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
            "h-11 w-full rounded-lg border border-primary/15 bg-background px-3 text-sm text-primary",
            prefix && "pl-7",
          )}
        />
      </div>
    </label>
  );
}

export function RecallCalculator() {
  const [m3, setM3] = useState(120);
  const [m6, setM6] = useState(180);
  const [m12, setM12] = useState(240);
  const [m24, setM24] = useState(300);
  const [visitValue, setVisitValue] = useState(320);
  const [attempts, setAttempts] = useState(3);
  const [capacity, setCapacity] = useState(40);

  const result = useMemo(() => {
    const t3 = m3 * 0.35;
    const t6 = m6 * 0.22;
    const t12 = m12 * 0.12;
    const t24 = m24 * 0.05;
    const v3 = t3 * visitValue;
    const v6 = t6 * visitValue;
    const v12 = t12 * visitValue;
    const v24 = t24 * visitValue;
    const patients = m3 + m6 + m12 + m24;
    const returning = t3 + t6 + t12 + t24;
    const total = v3 + v6 + v12 + v24;
    const calls = patients * Math.max(attempts, 1);
    const weeks = calls / Math.max(capacity, 1);
    const hours = (calls * 4) / 60;
    return { v3, v6, v12, v24, patients, returning, total, calls, weeks, hours };
  }, [m3, m6, m12, m24, visitValue, attempts, capacity]);

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Free Practice Tool"
          title="What is your recall backlog actually worth?"
          dek="Size the overdue-recall list you already have. Enter how many patients are overdue in each tranche and see the recoverable production, plus how many weeks of calling it takes to work the list."
        />
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_0.9fr]">
          <div className="space-y-8">
            <div>
              <h2 className="font-display text-2xl tracking-tight text-primary">
                Patients overdue for recall
              </h2>
              <div className="mt-5 space-y-5">
                <Field
                  label="3–6 months overdue"
                  hint="Recently lapsed — highest return · assumes 35% return"
                  value={m3}
                  onChange={setM3}
                  min={0}
                  step={10}
                />
                <Field
                  label="6–12 months overdue"
                  hint="Still familiar with the practice · assumes 22% return"
                  value={m6}
                  onChange={setM6}
                  min={0}
                  step={10}
                />
                <Field
                  label="12–24 months overdue"
                  hint="Needs a reason to come back · assumes 12% return"
                  value={m12}
                  onChange={setM12}
                  min={0}
                  step={10}
                />
                <Field
                  label="24+ months overdue"
                  hint="Many have moved or switched · assumes 5% return"
                  value={m24}
                  onChange={setM24}
                  min={0}
                  step={10}
                />
              </div>
            </div>
            <div>
              <h2 className="font-display text-2xl tracking-tight text-primary">
                Value and calling capacity
              </h2>
              <div className="mt-5 space-y-5">
                <Field
                  label="Avg value of a recall visit"
                  hint="Hygiene visit plus typical same-day treatment"
                  prefix="$"
                  value={visitValue}
                  onChange={setVisitValue}
                  min={0}
                  step={10}
                />
                <Field
                  label="Call attempts per patient"
                  hint="Most reactivations take more than one try"
                  value={attempts}
                  onChange={setAttempts}
                  min={1}
                  max={10}
                  step={1}
                />
                <Field
                  label="Recall calls staff can make per week"
                  hint="Realistically, on top of the day job"
                  value={capacity}
                  onChange={setCapacity}
                  min={1}
                  step={5}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/[0.06] bg-card p-6">
            <p className="text-[13px] font-medium text-secondary">
              Recoverable from the backlog you have
            </p>
            <p className="font-display mt-3 text-4xl tracking-tight text-primary">
              ~{usd(result.total)}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-secondary">
              From {Math.round(result.patients)} overdue patients, about {Math.round(result.returning)}{" "}
              are assumed to rebook when the list is worked. This is a one-time backlog, not monthly
              revenue.
            </p>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-secondary">3–6 months</dt>
                <dd className="text-primary">{usd(result.v3)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-secondary">6–12 months</dt>
                <dd className="text-primary">{usd(result.v6)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-secondary">12–24 months</dt>
                <dd className="text-primary">{usd(result.v12)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-secondary">24+ months</dt>
                <dd className="text-primary">{usd(result.v24)}</dd>
              </div>
            </dl>
            <h3 className="font-display mt-8 text-xl tracking-tight text-primary">
              What it takes to work it
            </h3>
            <p className="mt-3 text-sm text-secondary">
              ≈ {Math.round(result.calls)} call attempts · ≈ {Math.round(result.weeks)} weeks at your
              current capacity · ≈ {Math.round(result.hours)} staff hours
            </p>
            <div className="mt-6">
              <PrimaryPill href="/book-demo">See how EigenH AI works a backlog</PrimaryPill>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-3xl tracking-tight text-primary">How we calculate this</h2>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">
          <span className="font-medium text-primary">Backlog value.</span> Each tranche is multiplied
          by its own assumed return rate — 35%, 22%, 12% and 5% from most to least recent — and then
          by your average recall-visit value. Rates fall with time overdue because reachability and
          intent both fall; a single blended rate would hide which part of the list is worth working
          first.
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">
          <span className="font-medium text-primary">The working plan.</span> Call attempts = overdue
          patients × attempts per patient. Weeks = attempts ÷ the calls per week you entered. Staff
          hours assume ~4 minutes per attempt including the notes afterwards.
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">
          <span className="font-medium text-primary">Planning estimates only.</span> The return rates
          are illustrative industry-shaped assumptions, not measured EigenH AI performance, not a
          forecast of your results, and not a quote. Change the inputs to match your practice before
          using the number. Everything is calculated in your browser — nothing you type here is sent
          anywhere or recorded.
        </p>
        <Link
          href="/tools"
          className="mt-10 block max-w-xl rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
        >
          <p className="text-[13px] font-medium text-secondary">Also free</p>
          <h3 className="font-display mt-2 text-xl tracking-tight text-primary">
            Missed-call & follow-up calculator
          </h3>
          <p className="mt-2 text-sm text-secondary">
            Model the monthly opportunity in calls you are not answering.
          </p>
        </Link>
      </section>
    </>
  );
}
