import type { Metadata } from "next";
import { Faq, GhostPill, PageHero, PrimaryPill, Steps } from "@/components/ui";
import { ScheduleMock } from "@/components/mocks";

export const metadata: Metadata = {
  title: "Healthcare Scheduling Rules and Integrations",
  description:
    "See how EigenH AI uses office-approved scheduling rules and clearly labelled practice-management integration availability.",
};

const how = [
  {
    n: "01",
    title: "The request is identified",
    body: "A new visit, a different time, a cancellation, or help from the office — the intent is captured before any action.",
  },
  {
    n: "02",
    title: "Approved rules are checked",
    body: "The schedule source and connection approved for the deployment: provider, operatory, visit type, and timing considered together.",
  },
  {
    n: "03",
    title: "Completed or handed off",
    body: "Requests that fit the workflow are completed and recorded; anything outside the rules reaches staff with the reason and context.",
  },
  {
    n: "04",
    title: "The team reviews the outcome",
    body: "Scheduled, rescheduled, cancelled, or sent for review — every request ends in a visible outcome.",
  },
];

const rules = [
  {
    title: "Providers and hygienists",
    body: "Who the agent may book, and for which visit types.",
  },
  {
    title: "Operatories and resources",
    body: "Constrained chairs and equipment shape what can be offered.",
  },
  {
    title: "Visit types and duration",
    body: "Each visit type carries its approved length and conditions.",
  },
  {
    title: "New and existing patients",
    body: "Separate workflows for each, where the office wants them.",
  },
  {
    title: "Hours and after-hours behaviour",
    body: "What the agent may do while the office is closed.",
  },
  {
    title: "Reschedules and cancellations",
    body: "The timing conditions under which changes are allowed.",
  },
  {
    title: "Staff handoff triggers",
    body: "The requests that must always reach a person.",
  },
  {
    title: "Confirmation and follow-up",
    body: "How outcomes are confirmed and what happens next.",
  },
];

const labels = [
  { title: "Available", body: "Ready for the approved production workflow." },
  { title: "Pilot", body: "In a limited, reviewed deployment." },
  { title: "Planned", body: "On the product roadmap — not ready for production use." },
  { title: "Custom", body: "Requires a scoped implementation and technical review." },
];

const truth = [
  { title: "The controlling system", body: "Which system owns availability." },
  { title: "Where actions are written", body: "Where completed appointment actions land." },
  { title: "How conflicts surface", body: "How failed or conflicting updates appear to staff." },
  { title: "What needs validation", body: "The actions that require a staff check before they stand." },
  { title: "How changes reach the team", body: "How cancellations and changes are communicated." },
];

const faqs = [
  {
    q: "Can EigenH AI connect to our practice-management system?",
    a: "It depends on the system, required actions, and deployment stage. Tell us what you use and what the agent needs to do. We will confirm the current availability label before proposing the workflow.",
  },
  {
    q: "Can staff control which appointments EigenH AI handles?",
    a: "Yes. The practice defines the visit types, timing, resources, and exceptions the agent may handle.",
  },
  {
    q: "What happens if a schedule update fails?",
    a: "The workflow should surface the failure and send the request to staff. EigenH AI should not tell a patient an appointment is complete when the approved schedule source did not accept the action.",
  },
];

export default function SchedulePage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Scheduling & Integrations"
          title="Scheduling that follows the way your practice works"
          dek="Handle appointment requests using approved rules for providers, operatories, visit types, hours, and escalation, with the connection path confirmed before implementation."
          actions={
            <>
              <PrimaryPill href="/book-demo">Book a workflow demo</PrimaryPill>
              <GhostPill href="/contact">Ask about your system</GhostPill>
            </>
          }
        />
        <div className="mt-12">
          <ScheduleMock />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What happens during a patient call
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          A schedule combines providers, operatories, visit types, lengths, hours, and the exceptions
          your front desk handles from experience. EigenH AI maps what the agent may complete, what
          it may offer, and what must go to staff — a clear outcome, not automation for its own sake.
        </p>
        <div className="mt-10">
          <Steps items={how} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          The rules your team can define
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          EigenH AI needs your office&apos;s rules before it should act on a patient&apos;s request.
          All of these stay yours to approve.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {rules.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Integration claims stay tied to product reality
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Healthcare practices run different practice-management systems and configurations. We do
          not treat a planned connector as a live one — during evaluation the required connection is
          labelled, and the label is what governs.
        </p>
        <p className="mt-4 max-w-2xl text-sm text-secondary">
          Any named integration on this site carries one of these labels after the product owner
          confirms its status.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {labels.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          One schedule, one version of the truth
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Automation must not create a second source of truth. Before launch, the practice and
          EigenH AI agree on:
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {truth.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-secondary">
          A workflow is not ready because one ideal request worked. We validate routine cases,
          after-hours behaviour, unavailable options, changes, cancellations, and staff handoffs
          before production use.
        </p>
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
    </>
  );
}
