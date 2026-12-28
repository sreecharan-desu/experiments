import type { Metadata } from "next";
import Link from "next/link";
import { Faq, GhostPill, MoreCue, PageHero, PrimaryPill, StatusPill, Steps } from "@/components/ui";

export const metadata: Metadata = {
  title: "Patient Calls & Follow-up Features",
  description:
    "How EigenH AI answers patient calls, recovers missed calls, runs approved follow-up, and escalates to staff — with every outcome recorded.",
};

const how = [
  {
    n: "01",
    title: "A patient calls",
    body: "During lunch, after close, or as the second simultaneous call — the call is answered.",
  },
  {
    n: "02",
    title: "Moved forward, not parked",
    body: "The reason captured, the details collected, and the next approved action taken. Patients can change direction mid-conversation.",
  },
  {
    n: "03",
    title: "A person when it matters",
    body: "Pain, urgent requests, and questions about care, benefits, or balances move to your escalation path with context attached.",
  },
  {
    n: "04",
    title: "Every conversation ends recorded",
    body: "Outcome and next step confirmed — a focused queue of what still needs a person, not a wall of recordings.",
  },
];

const covers = [
  {
    title: "Calls answered at any hour",
    body: "After-hours, lunch, and overflow when the front desk is already on a line.",
  },
  {
    title: "Missed-call recovery",
    body: "The missed-call list worked back before those callers reach another office.",
  },
  {
    title: "Approved follow-up outreach",
    body: "Recall, unscheduled care, and confirmation prompts — on your contact policy.",
  },
  {
    title: "Responses and opt-outs recorded",
    body: "Per patient: responses, callback requests, declines, and opt-outs — respected and logged.",
  },
  {
    title: "An outcome on every conversation",
    body: "What happened and what happens next, confirmed at the end of every call.",
  },
  {
    title: "Staff handoffs with context",
    body: "Questions outside the workflow reach your team with the reason and patient context attached.",
  },
];

const faqs = [
  {
    q: "Who controls the outreach policy?",
    a: "The practice. For every follow-up workflow you choose the audience, timing, channel, message, attempt limits, and stop conditions. Declines and opt-outs are recorded, and outreach stops or changes according to your approved policy and applicable requirements.",
  },
  {
    q: "Does it do emergency or clinical triage?",
    a: "No. Pain and urgent requests move immediately to the practice's chosen escalation path with context attached. The agent does not provide emergency or clinical triage, and questions about care go to your team.",
  },
  {
    q: "What do staff review afterwards?",
    a: "Calls answered by time and reason, contact attempts and response status, callback requests and unresolved questions, and the work handed to staff — a focused queue of what still needs a person.",
  },
];

export default function CommunicationsPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Communications"
          title="Patient communications with a recorded outcome"
          dek="Patient calls answered at any hour, missed calls and approved follow-up worked to a clear status, and conversations handed to staff with the context already captured."
          actions={
            <>
              <PrimaryPill href="/book-demo">Book a demo</PrimaryPill>
              <GhostPill href="/analytics">See what you can measure</GhostPill>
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
          How communications reach an outcome
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Answered, not just logged — every conversation ends with a recorded outcome and a next
          step.
        </p>
        <div className="mt-10">
          <Steps items={how} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What communications covers today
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
            href="/features/schedules"
            className="group rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
          >
            <h3 className="font-display text-xl tracking-tight text-primary">Schedules</h3>
            <p className="mt-2 text-sm text-secondary">Scheduling that follows your office rules</p>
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
