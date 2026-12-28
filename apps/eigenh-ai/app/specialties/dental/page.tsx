import type { Metadata } from "next";
import Link from "next/link";
import { pmsSystems } from "@/lib/site";
import { Faq, GhostPill, PageHero, PrimaryPill, StatusPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "AI Front Desk for Dental Practices",
  description:
    "EigenH AI answers dental practice calls 24/7, books within office-approved rules, works the recall list, and shows staff every call's outcome. Book a demo.",
};

const insurance = [
  { name: "Stedi", status: "live" as const },
  {
    name: "DentalXChange",
    status: "sandbox" as const,
    note: "Test environment only — not yet cleared for patient data",
  },
  { name: "Availity", status: "planned" as const },
  { name: "Vyne Dental", status: "planned" as const },
  { name: "Optum / Change Healthcare", status: "planned" as const },
  { name: "Waystar", status: "planned" as const },
  { name: "Onederful", status: "planned" as const },
  { name: "Zuub", status: "planned" as const },
];

const handles = [
  {
    eyebrow: "After hours",
    title: "Every call answered, 24/7",
    body: "Evenings, weekends, and the Monday rush — new-patient, hygiene, and treatment visits booked within the rules your office approves.",
  },
  {
    eyebrow: "Peak overlap",
    title: "Overflow taken, urgency escalated",
    body: "The second simultaneous call gets answered. Pain, swelling, and trauma go to your team immediately, with the transcript.",
  },
  {
    eyebrow: "Recall",
    title: "The recall list, actually worked",
    body: "Missed calls, recall, and approved follow-up — worked continuously, with staff shown which patients still need attention.",
  },
];

const recordItems = [
  "New-patient calls",
  "Hygiene recall",
  "Reschedules and cancellations",
  "Missed-call recovery",
  "Unscheduled treatment follow-up",
  "Emergency triage to staff",
];

const leaks = [
  {
    title: "The 7pm toothache call",
    body: "Patients call when the problem is on their mind — often evenings and weekends. A Friday-night voicemail competes with every office they can reach by Monday.",
  },
  {
    title: "The second call at 10am",
    body: "Mid-morning, the front desk is checking in, taking payments, and on line one. The second simultaneous call loses — and never shows up in a report.",
  },
  {
    title: "The recall list nobody works",
    body: "One reminder, maybe one callback, then the day takes over. The list goes stale, and open hygiene slots follow.",
  },
];

const costs = [
  { value: "$360", label: "Modeled lost production per day" },
  { value: "$7,200", label: "Modeled lost production per month" },
  { value: "≈$86,000", label: "Modeled lost production per year" },
];

const assumptions = [
  "30 inbound calls per business day",
  "20% go unanswered (busy line, lunch, after hours)",
  "60% of unanswered calls were appointment-seeking",
  "40% of those callers are never recovered",
  "$250 average production per appointment",
  "20 business days per month",
];

const faqs = [
  {
    q: "Is it HIPAA-safe?",
    a: "Yes. EigenH AI is HIPAA compliant as a business associate, and a BAA is signed before production PHI moves. The panel here shows where each safeguard stands.",
  },
  {
    q: "Does it work with my PMS?",
    a: "10 major practice-management systems are live today through NexHealth, each labeled with its status in the table above. Running something else? Custom integrations are built for committed customers.",
  },
  {
    q: "What if it can't answer?",
    a: "It hands the call to a person instead of guessing. Anything outside your approved workflow goes to your team with the caller's request, the transcript, and a next step.",
  },
];

export default function DentalPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Dental · Live today"
          title="The receptionist who never leaves the front desk."
          dek="Every patient call answered — evenings, weekends, and the second line at 10am — booked under your office rules and written straight into your practice-management system. And the recall list your team never gets to finally gets worked."
          actions={<PrimaryPill href="/demo">Hear it answer a call</PrimaryPill>}
        />
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-medium text-secondary">Practice-management systems</p>
              <p className="text-sm text-secondary">10 live</p>
            </div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {pmsSystems.map((name) => (
                <li
                  key={name}
                  className="rounded-full border border-primary/10 px-3 py-1 text-sm text-primary"
                >
                  {name}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-secondary">One NexHealth connection, maintained per system.</p>
          </div>
          <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
            <p className="text-[13px] font-medium text-secondary">Insurance eligibility</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/10 px-3 py-1 text-sm text-primary">
                Stedi <StatusPill status="live" />
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/10 px-3 py-1 text-sm text-primary">
                DentalXChange <StatusPill status="sandbox" />
              </span>
            </div>
            <p className="mt-4 text-sm text-secondary">6 more planned — See the full table</p>
          </div>
        </div>
      </section>

      <section id="integrations" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">Integrations · Ready today</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          10 major practice-management systems. Live now.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Scheduling access is delivered through the NexHealth API — one connection, maintained per
          system. If your PMS is on this list, scheduling and rescheduling work on day one.
        </p>
        <div className="mt-10 overflow-hidden rounded-2xl border border-primary/[0.06] bg-card">
          <div className="flex items-center justify-between border-b border-primary/5 px-5 py-4">
            <h3 className="font-display text-xl tracking-tight text-primary">
              Practice-management systems
            </h3>
            <p className="text-sm text-secondary">10 live</p>
          </div>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Practice-management systems and their availability status</caption>
            <thead className="text-secondary">
              <tr className="border-b border-primary/5">
                <th className="px-5 py-3 font-medium">System</th>
                <th className="px-5 py-3 font-medium">Connectivity</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {pmsSystems.map((name) => (
                <tr key={name} className="border-b border-primary/5 last:border-0">
                  <td className="px-5 py-3 text-primary">{name}</td>
                  <td className="px-5 py-3 text-secondary">via NexHealth</td>
                  <td className="px-5 py-3">
                    <StatusPill status="live" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="font-display mt-12 text-2xl tracking-tight text-primary">
          Insurance networks and eligibility
        </h3>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-secondary">
          Separate work, not covered by the NexHealth connection. Stedi is live in production today —
          every other network carries its own status label below.
        </p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-primary/[0.06] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Insurance networks and their availability status</caption>
            <thead className="text-secondary">
              <tr className="border-b border-primary/5">
                <th className="px-5 py-3 font-medium">System</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {insurance.map((row) => (
                <tr key={row.name} className="border-b border-primary/5 last:border-0">
                  <td className="px-5 py-3 text-primary">
                    {row.name}
                    {row.note ? (
                      <span className="mt-1 block text-xs text-secondary">{row.note}</span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">
          Eligibility work is prepared by the Insurance Agent. The agent being live does not mean
          every connection behind it is — the labels above govern. Missing or uncertain coverage
          details go to staff, not to the patient.
        </p>
        <ul className="mt-4 flex flex-wrap gap-3 text-sm text-secondary">
          <li>Live Working in production today</li>
          <li>Sandbox Built and tested, not yet cleared for patient data</li>
          <li>Planned On the roadmap, not built yet</li>
        </ul>
        <div className="mt-10 rounded-2xl border border-primary/[0.06] bg-card p-5">
          <h3 className="font-display text-xl tracking-tight text-primary">Running something else?</h3>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            Custom integrations are built for committed customers. Tell us the system and the
            workflow, and we will tell you what is realistic.
          </p>
          <div className="mt-4">
            <GhostPill href="/contact">Ask about your system</GhostPill>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">How EigenH AI handles it</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Answer the call, act inside your rules, show the outcome.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          One product, five agents — three live today: Appointment answers and schedules, Follow-up
          works recall, Insurance prepares eligibility. Reputation and Payment are planned and
          labeled that way.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {handles.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <p className="text-[13px] font-medium text-secondary">{item.eyebrow}</p>
              <h3 className="font-display mt-2 text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-2xl border border-primary/[0.06] bg-card p-5">
          <h3 className="font-display text-xl tracking-tight text-primary">
            Every call ends with a record your staff can review
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            Intent, outcome, transcript, and next step — completed, changed, cancelled, or handed
            off. The invisible losses finally show up in a report you can act on.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {recordItems.map((item) => (
              <li
                key={item}
                className="rounded-full border border-primary/10 px-3 py-1 text-sm text-secondary"
              >
                {item}
              </li>
            ))}
          </ul>
          <Link href="/agents" className="mt-4 inline-block text-sm text-primary/50 hover:text-primary">
            See all five agents and what&apos;s live
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">The problem, and its cost</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Three leaks every practice knows about.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          None of these are staff failures. One or two people cannot cover a phone line that is
          busiest exactly when the office is busiest.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {leaks.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {costs.map((item) => (
            <div key={item.label} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <p className="text-[11px] uppercase tracking-wider text-secondary">
                Illustrative example
              </p>
              <p className="font-display mt-2 text-4xl tracking-tight text-primary">{item.value}</p>
              <p className="mt-2 text-sm text-primary">{item.label}</p>
              <p className="mt-1 text-xs text-secondary">Worked example, not customer data</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm font-medium text-primary">See the assumptions behind those numbers</p>
        <ul className="mt-3 max-w-xl space-y-1 text-sm text-secondary">
          {assumptions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-4 max-w-2xl text-sm text-secondary">
          Cut every assumption in half and the model still loses over $16,000 a year.
        </p>
        <Link
          href="/blog/cost-of-a-missed-call-dental-practice"
          className="mt-4 inline-block text-sm text-primary/50 hover:text-primary"
        >
          Read the full model and plug in your own numbers
        </Link>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Run the model against your own call log.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Bring last month&apos;s numbers to a demo and see which of those calls EigenH AI would have
          answered, booked, or handed to your team.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">The questions every office asks</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Asked at every demo. Answered here.
        </h2>
        <div className="mt-10">
          <Faq items={faqs} />
        </div>
        <Link href="#integrations" className="mt-6 inline-block text-sm text-primary/50 hover:text-primary">
          Check the table
        </Link>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">Pricing</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Quoted per practice.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          There is no published price list. Book a demo, tell us about your locations and call
          volume, and we will quote your practice.
        </p>
        <Link href="/pricing" className="mt-4 inline-block text-sm text-primary/50 hover:text-primary">
          See the pricing page
        </Link>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Hear EigenH AI answer a call.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Walk through an inbound dental call from the patient&apos;s request to the appointment
          outcome and staff-visible next step.
        </p>
        <div className="mt-8">
          <PrimaryPill href="/demo">Listen to the live demo</PrimaryPill>
        </div>
      </section>
    </>
  );
}
