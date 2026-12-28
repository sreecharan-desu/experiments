import type { Metadata } from "next";
import Link from "next/link";
import { Faq, GhostPill, MoreCue, PageHero, PrimaryPill, StatusPill, Steps } from "@/components/ui";

export const metadata: Metadata = {
  title: "Patient Scheduling: Office Rules & Recall",
  description:
    "How EigenH AI schedules, reschedules, and recalls patients within office-approved rules — delivered by the Appointment and Follow-up Agents.",
};

const how = [
  {
    n: "01",
    title: "A request arrives",
    body: "New or existing patient, reschedule, cancellation, or a recall response — at any hour.",
  },
  {
    n: "02",
    title: "Booked within office rules",
    body: "Providers, operatories, visit types, hours, and timing — the agent offers only what your office allows.",
  },
  {
    n: "03",
    title: "Outside the rules? Staff take it",
    body: "Urgent, complex, or out-of-policy requests go to staff with the context captured — the agent never guesses.",
  },
  {
    n: "04",
    title: "The schedule is updated",
    body: "Scheduled, moved, cancelled, or sent for review — recorded with the next step.",
  },
];

const covers = [
  {
    title: "New and existing patient requests",
    body: "Appointment requests completed within approved rules, at any hour.",
  },
  {
    title: "Reschedules and cancellations",
    body: "Changes handled the same way — and short-notice openings surfaced for recovery.",
  },
  {
    title: "Your rules, honored",
    body: "Office hours, provider, operatory, visit-type, and timing rules decide what can be offered.",
  },
  {
    title: "Confirmations and prompts",
    body: "Appointment confirmation and rescheduling prompts run on your approved cadence.",
  },
  {
    title: "Recall, worked",
    body: "Hygiene and preventive recall worked from approved lists — staff see the exceptions, not the whole list.",
  },
  {
    title: "Handoffs to staff",
    body: "Urgent, complex, or out-of-policy situations reach your team with context attached.",
  },
];

const faqs = [
  {
    q: "Where does availability come from?",
    a: "The agent works from the scheduling source and connection approved for the deployment, so the times it offers reflect the schedule your team manages. Integration availability is confirmed during evaluation and labelled available, pilot, planned, or custom — no connection is assumed.",
  },
  {
    q: "Is recall part of scheduling?",
    a: "Yes. The Follow-up Agent works approved recall and follow-up lists and records whether each patient scheduled, asked for a callback, declined, or did not respond. Staff see the exceptions, not the whole list.",
  },
  {
    q: "What do staff see afterwards?",
    a: "Whether an appointment was scheduled, moved, cancelled, or sent for review, with the context needed to continue — plus after-hours and peak-hour demand, and the requests that could not be completed and why. These are operational records, not promised revenue results.",
  },
];

export default function SchedulesFeaturePage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Schedules"
          title="Scheduling that stays inside your rules"
          dek="Appointment requests, rescheduling, cancellations, and recall — handled within the providers, operatories, visit types, hours, and handoff rules your office approves."
          actions={
            <>
              <PrimaryPill href="/book-demo">Book a demo</PrimaryPill>
              <GhostPill href="/schedule">See scheduling workflows</GhostPill>
            </>
          }
        />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">Delivered by</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Link
            href="/agents/appointment-agent"
            className="group rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
          >
            <h2 className="font-display text-2xl tracking-tight text-primary">
              AI Appointment Agent
            </h2>
            <p className="mt-2 text-sm text-secondary">Keep every chair full</p>
            <MoreCue>Meet the agent</MoreCue>
          </Link>
          <Link
            href="/agents/follow-up-agent"
            className="group rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
          >
            <h2 className="font-display text-2xl tracking-tight text-primary">AI Follow-up Agent</h2>
            <p className="mt-2 text-sm text-secondary">Bring patients back</p>
            <MoreCue>Meet the agent</MoreCue>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          How scheduling stays inside your rules
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          The practice decides which requests can be completed without a person. The agents work
          inside that decision.
        </p>
        <div className="mt-10">
          <Steps items={how} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What scheduling covers today
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {covers.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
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
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-3xl tracking-tight text-primary">Other features</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Link
            href="/features/communications"
            className="group rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
          >
            <h3 className="font-display text-xl tracking-tight text-primary">Communications</h3>
            <p className="mt-2 text-sm text-secondary">
              Every call answered, every outcome recorded
            </p>
            <MoreCue>Learn more</MoreCue>
          </Link>
          <Link
            href="/features/forms"
            className="group rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
          >
            <div className="flex items-center gap-2">
              <h3 className="font-display text-xl tracking-tight text-primary">Forms</h3>
              <StatusPill status="coming" />
            </div>
            <p className="mt-2 text-sm text-secondary">
              Planned: pre-visit paperwork, collected earlier
            </p>
            <MoreCue>Learn more</MoreCue>
          </Link>
        </div>
      </section>
    </>
  );
}
