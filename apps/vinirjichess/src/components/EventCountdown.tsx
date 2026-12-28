"use client";

import { countdownParts } from "@/lib/countdown";

const UNITS = [
  { key: "days", label: "days" },
  { key: "hours", label: "hours" },
  { key: "minutes", label: "mins" },
  { key: "seconds", label: "secs" },
] as const;

export function EventCountdown({
  endsAt,
  now,
  label,
}: {
  endsAt: number;
  now: number;
  label: string;
}) {
  const remaining = endsAt - now;
  if (remaining <= 0) return null;
  const parts = countdownParts(remaining);

  return (
    <section
      className="mb-5 rounded-control border border-ink/10 bg-brand/20 px-4 py-4"
      aria-live="polite"
    >
      <p className="text-eyebrow text-ink/70">{label}</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {UNITS.map((unit) => (
          <div key={unit.key} className="rounded-control bg-surface px-2 py-3 text-center">
            <p className="font-mono text-2xl font-medium tabular-nums leading-none tracking-tight sm:text-3xl">
              {String(parts[unit.key]).padStart(2, "0")}
            </p>
            <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">
              {unit.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
