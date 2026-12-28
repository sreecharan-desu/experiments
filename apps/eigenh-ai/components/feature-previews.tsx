import type { CSSProperties } from "react";
import type { Agent } from "@/lib/site";
import { cn } from "@/lib/cn";

export function AgentPreviewStage({ agent }: { agent: Agent }) {
  if (agent.slug === "appointment-agent") return <CallPreview />;
  if (agent.slug === "follow-up-agent") return <RecallPreview />;
  if (agent.slug === "insurance-agent") return <CoveragePreview />;
  if (agent.slug === "reputation-agent") return <FeedbackPreview />;
  return <BalancePreview />;
}

export function CallPreview() {
  return (
    <div className="flex h-full min-h-[148px] flex-col justify-between">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
        Incoming call
      </p>
      <div>
        <div className="mb-4 grid size-10 place-items-center rounded-full border border-live/30 bg-card">
          <span className="size-2 rounded-full bg-live" />
        </div>
        <p className="text-sm font-medium text-primary">After-hours call answered</p>
        <p className="mt-1 text-xs text-secondary">AI Appointment Agent · No voicemail, no missed patient</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip>0:12</Chip>
          <Chip>Tue 10:30 AM booked</Chip>
          <Chip>Answered</Chip>
        </div>
      </div>
    </div>
  );
}

export function RecallPreview() {
  const rows = ["Sent", "Replied", "Queued"] as const;
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
        Recall queue
      </p>
      <ul className="space-y-3">
        {rows.map((row, i) => (
          <li key={row}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-primary">{row}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-primary/10">
              <div
                className="preview-bar h-full rounded-full bg-live"
                style={{ animationDelay: `${120 + i * 140}ms` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CoveragePreview() {
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between text-[#F1EFE8]">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">
        Eligibility check
      </p>
      <div>
        <p className="font-display text-3xl tracking-tight">Coverage active</p>
        <p className="mt-2 text-xs text-white/50">AI Insurance Agent · Gaps flagged for staff</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="preview-bar h-full rounded-full bg-[#4FD1A5]" />
        </div>
      </div>
    </div>
  );
}

export function FeedbackPreview() {
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between opacity-80">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
        Feedback request
      </p>
      <div>
        <p className="text-sm font-medium text-primary">Review posted</p>
        <p className="mt-1 text-xs text-secondary">AI Reputation Agent</p>
      </div>
    </div>
  );
}

export function BalancePreview() {
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between opacity-80">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
        Outstanding balance
      </p>
      <div>
        <p className="font-display text-3xl tracking-tight text-primary">$240.00</p>
        <p className="mt-2 text-xs text-secondary">Reminder sent · link secure</p>
      </div>
    </div>
  );
}

export function SchedulePreview() {
  const days = ["Mon 7", "Tue 8", "Wed 9", "Thu 10", "Fri 11"];
  const slots = [
    ["J. Kim", "Crown seat"],
    ["M. Alvarez", "New patient exam"],
    ["E. Cohen", "Hygiene recall"],
  ] as const;
  return (
    <div className="flex h-full min-h-[164px] flex-col">
      <div className="mb-3 flex flex-wrap gap-1.5 text-[11px] text-secondary">
        {days.map((d, i) => (
          <span
            key={d}
            className={
              i === 2
                ? "rounded-full bg-primary px-2 py-0.5 text-background"
                : "rounded-full px-2 py-0.5"
            }
          >
            {d}
          </span>
        ))}
      </div>
      <ul className="space-y-1.5">
        {slots.map(([name, type], i) => (
          <li
            key={name}
            className="preview-chip flex items-center justify-between rounded-lg bg-card px-2.5 py-1.5 text-xs"
            style={{ animationDelay: `${80 + i * 90}ms` }}
          >
            <span className="text-primary">
              {name} · {type}
            </span>
            {i > 0 ? <span className="text-[10px] text-accent">via Agent</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HandoffPreview() {
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
        Practice coverage
      </p>
      <div className="rounded-xl bg-accent/[0.08] px-3 py-3">
        <p className="text-sm font-medium text-primary">Caller in pain — routed to front desk</p>
        <p className="mt-1 text-xs text-secondary">Full context attached</p>
        <span className="mt-3 inline-flex rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-background">
          To front desk
        </span>
      </div>
    </div>
  );
}

export function VisibilityPreview() {
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between text-[#F1EFE8]">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">
        Front-desk visibility
      </p>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["312", "Calls answered"],
          ["214", "Booked on the call"],
          ["41", "Routed to staff"],
        ].map(([value, label], i) => (
          <div
            key={label}
            className="preview-chip rounded-xl bg-white/8 px-2 py-3"
            style={{ animationDelay: `${80 + i * 100}ms` }}
          >
            <p className="font-display text-xl tracking-tight">{value}</p>
            <p className="mt-1 text-[10px] leading-snug text-white/50">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DentalPreview() {
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">Dental</p>
      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="relative grid size-2 place-items-center">
            <span className="absolute size-2 animate-ping rounded-full bg-live/50" />
            <span className="relative size-1.5 rounded-full bg-live" />
          </span>
          <span className="text-sm font-medium text-primary">Live specialty</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["Open Dental", "Dentrix", "Eaglesoft", "Curve Dental"].map((name, i) => (
            <Chip key={name} className="preview-chip" style={{ animationDelay: `${60 + i * 70}ms` }}>
              {name}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SpecialtyQuietPreview({ name }: { name: string }) {
  return (
    <div className="flex h-full min-h-[164px] flex-col justify-between">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">{name}</p>
      <div className="grid size-12 place-items-center rounded-full border border-primary/10">
        <span className="size-1.5 rounded-full bg-primary/25" />
      </div>
    </div>
  );
}

function Chip({
  children,
  className,
  style,
}: {
  children: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full bg-primary/8 px-2.5 py-0.5 text-[11px] text-primary",
        className,
      )}
      style={style}
    >
      {children}
    </span>
  );
}
