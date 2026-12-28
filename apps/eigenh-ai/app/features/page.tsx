import type { Metadata } from "next";
import Link from "next/link";
import { Faq, GhostPill, PageHero, PrimaryPill, StatusPill, Steps } from "@/components/ui";

export const metadata: Metadata = {
  title: "Front-Desk Features & AI Agents",
  description:
    "See what EigenH AI handles for front desks — scheduling, patient communications, and planned forms work — and which AI agent delivers each capability.",
};

const features = [
  {
    href: "/features/schedules",
    title: "Schedules",
    dek: "Scheduling that follows your office rules",
    body: "Appointment requests, rescheduling, cancellations, and recall handled within the providers, visit types, hours, and handoff rules your office approves.",
    delivered: "Delivered by AI Appointment Agent and AI Follow-up Agent",
  },
  {
    href: "/features/communications",
    title: "Communications",
    dek: "Every call answered, every outcome recorded",
    body: "Patient calls answered at any hour, missed calls worked back, and approved follow-up run to a clear status — with escalation to staff when a person is needed.",
    delivered: "Delivered by AI Appointment Agent and AI Follow-up Agent",
  },
  {
    href: "/features/forms",
    title: "Forms",
    dek: "Planned: pre-visit paperwork, collected earlier",
    body: "Planned: request intake details and required paperwork before the visit, and put anything missing in front of staff. Not delivered by a live agent today.",
    planned: true,
  },
];

const how = [
  {
    n: "01",
    title: "A patient reaches out",
    body: "Calls answered at any hour — after-hours, lunch, and the second simultaneous line.",
  },
  {
    n: "02",
    title: "The right agent acts inside your rules",
    body: "Scheduling, follow-up, and eligibility work completed within office-approved workflows. Anything outside them goes to staff.",
  },
  {
    n: "03",
    title: "The outcome is recorded",
    body: "Intent, outcome, transcript, and next step — written to the schedule and visible to the team.",
  },
];

const faqs = [
  {
    q: "Which features are live today?",
    a: "Schedules and Communications are live, delivered by the Appointment and Follow-up Agents. Forms — pre-visit intake and paperwork collection — is planned, and its page is labelled that way; nothing on it is presented as available.",
  },
  {
    q: "What's the difference between a feature and an agent?",
    a: "Features describe EigenH AI by the front-desk job; agents are who does the work. Each feature page names the agent that delivers it, so you can see exactly where a capability comes from.",
  },
  {
    q: "Does EigenH AI make clinical decisions?",
    a: "No. EigenH AI does administrative work only — it does not diagnose, recommend treatment, or make clinical decisions. Questions about care go to your team.",
  },
  {
    q: "What are the boundaries?",
    a: "The same everywhere: your team approves the workflows, the agent completes what falls inside them, and anything urgent, complex, or out of policy goes to staff with the context already captured.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Platform features"
          title="What EigenH AI handles for your front desk"
          dek="One intelligent front desk, organised into capability areas — each one live through a named agent, or labelled planned until it is."
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
            >
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl tracking-tight text-primary">{item.title}</h2>
                {item.planned ? <StatusPill status="coming" /> : null}
              </div>
              <p className="mt-2 text-sm font-medium text-primary">{item.dek}</p>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
              {item.delivered ? (
                <p className="mt-3 text-xs text-secondary">{item.delivered}</p>
              ) : null}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Features are jobs. Agents do them.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          A practice does not buy an AI agent — it buys fewer missed calls, a fuller schedule, and
          less unfinished follow-up. Each capability area names the agent that does the work.
        </p>
        <div className="mt-10">
          <Steps items={how} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">FAQ</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-10">
          <Faq items={faqs} />
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <PrimaryPill href="/book-demo">Book a demo</PrimaryPill>
          <GhostPill href="/agents">Meet the agents</GhostPill>
        </div>
      </section>
    </>
  );
}
