import { StatusPill } from "@/components/pills";
import { agents } from "@/lib/site";
import { cn } from "@/lib/cn";
import { FeatureCard } from "@/components/feature-card";
import { AgentPreviewStage } from "@/components/feature-previews";
import { InView } from "@/components/in-view";

export function CoverageMock() {
  const rows = [
    {
      title: "After-hours call answered",
      dek: "AI Appointment Agent · No voicemail, no missed patient",
      status: "Answered",
    },
    {
      title: "Eligibility prepared for tomorrow's visits",
      dek: "AI Insurance Agent · Gaps flagged for staff",
      status: "Prepared",
    },
    {
      title: "Caller in pain — routed to front desk",
      dek: "Full context attached",
      status: "To front desk",
      highlight: true,
    },
    {
      title: "Cleaning rescheduled for Thursday",
      dek: "AI Appointment Agent · Written to Open Dental",
      status: "Booked",
    },
    {
      title: "Incoming call — new patient",
      dek: "AI Appointment Agent · Answered on the second ring",
      status: "Answered",
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/[0.08] bg-card shadow-[0_32px_80px_-48px_hsl(var(--ink)/0.55)]">
      <div className="flex items-center justify-between gap-4 border-b border-primary/5 px-5 py-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
            Practice coverage
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm text-primary">
            <span className="relative grid size-2 place-items-center">
              <span className="absolute size-2 animate-ping rounded-full bg-live/50" />
              <span className="relative size-1.5 rounded-full bg-live" />
            </span>
            Reception — connected
          </p>
        </div>
        <p className="max-w-[9rem] text-right text-[10px] uppercase leading-relaxed tracking-wider text-secondary sm:max-w-none">
          Illustrative scenario — not live practice data
        </p>
      </div>
      <ul>
        {rows.map((row) => (
          <li
            key={row.title}
            className={cn(
              "flex items-start justify-between gap-4 border-b border-primary/5 px-5 py-3.5 last:border-0",
              row.highlight && "bg-accent/[0.06]",
            )}
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-primary">{row.title}</p>
              <p className="mt-0.5 text-xs text-secondary">{row.dek}</p>
            </div>
            <span
              className={
                row.highlight
                  ? "shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-background"
                  : "shrink-0 rounded-full border border-primary/10 px-2.5 py-0.5 text-[11px] text-secondary"
              }
            >
              {row.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AgentShowcase() {
  return (
    <InView className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {agents.map((agent) => (
        <FeatureCard
          key={agent.slug}
          href={agent.href}
          darkPreview={agent.slug === "insurance-agent"}
          preview={<AgentPreviewStage agent={agent} />}
          badge={<StatusPill status={agent.status === "planned" ? "coming" : "live"} />}
          title={agent.name}
          body={agent.tagline}
        />
      ))}
    </InView>
  );
}

export function VisibilityMock() {
  const rows = [
    ["Patient asking about implant pricing", "Needs a treatment coordinator — transcript ready"],
    ["Coverage gap on tomorrow's 9:10 visit", "Subscriber ID missing — flagged for staff"],
    ["Urgent exam request — 3:40 slot today", "Matched to an office-designated urgent slot"],
    ["Recall list — 12 patients contacted", "3 booked, 2 asked for a call back"],
  ];
  return (
    <InView>
      <div className="overflow-hidden rounded-2xl border border-primary/[0.06] bg-card">
        <div className="bg-[#042C53] px-5 py-5 text-[#F1EFE8]">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">
            Front-desk visibility
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <Stat label="Calls answered" value="312" hint="in a sample week" />
            <Stat label="Booked on the call" value="214" hint="written to the PMS" />
            <Stat label="Routed to staff" value="41" hint="with context attached" />
          </div>
        </div>
        <ul>
          {rows.map(([title, dek]) => (
            <li key={title} className="border-b border-primary/5 px-5 py-3.5 last:border-0">
              <p className="text-sm font-medium text-primary">{title}</p>
              <p className="mt-0.5 text-xs text-secondary">{dek}</p>
            </li>
          ))}
        </ul>
      </div>
    </InView>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl bg-white/[0.06] px-2.5 py-3 sm:px-3">
      <p className="font-display text-2xl font-medium tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-white/70">{label}</p>
      <p className="text-[11px] text-white/40">{hint}</p>
    </div>
  );
}

export function ScheduleMock() {
  return (
    <div className="overflow-hidden rounded-2xl border border-primary/[0.06] bg-card p-4">
      <div className="mb-3 flex gap-2 text-xs text-secondary">
        {["Mon 7", "Tue 8", "Wed 9", "Thu 10", "Fri 11"].map((d, i) => (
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
      <div className="grid grid-cols-[88px_1fr] gap-2 text-xs">
        <div className="space-y-6 text-secondary">
          <p>Dr. Rivera · DDS</p>
          <p>Dr. Chen · DDS</p>
          <p>A. Brooks · RDH</p>
        </div>
        <div className="space-y-2">
          {[
            ["J. Kim", "Crown seat"],
            ["M. Alvarez", "New patient exam", true],
            ["R. Lopez", "Composite filling"],
            ["E. Cohen", "Hygiene recall", true],
          ].map(([name, type, via]) => (
            <div
              key={String(name)}
              className="flex items-center justify-between rounded-lg bg-background px-3 py-2"
            >
              <span className="text-primary">
                {name} · {type}
              </span>
              {via ? <span className="text-[10px] text-accent">via Agent</span> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AnalyticsBoard({
  rows,
}: {
  rows: { label: string; trend: string; value: string; caption: string }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {rows.map((row) => (
        <div
          key={row.label}
          className="rounded-2xl border border-primary/[0.06] bg-card px-4 py-4"
        >
          <p className="text-xs text-secondary">{row.trend}</p>
          <p className="font-display mt-2 text-3xl tracking-tight text-primary">{row.value}</p>
          <p className="mt-1 text-sm font-medium text-primary">{row.label}</p>
          <p className="mt-1 text-xs text-secondary">{row.caption}</p>
        </div>
      ))}
    </div>
  );
}

export function WorkflowMock({
  title,
  steps,
}: {
  title: string;
  steps: string[];
}) {
  return (
    <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
      <p className="text-[11px] uppercase tracking-wider text-secondary">{title}</p>
      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => (
          <li key={step} className="flex items-center gap-3 text-sm">
            <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 font-mono text-[11px] text-primary">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="text-primary">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
