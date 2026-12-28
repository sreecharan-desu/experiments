import type { Metadata } from "next";
import Link from "next/link";
import { Faq, PageHero, PrimaryPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "EigenH AI Pricing for Healthcare Practices",
  description:
    "How EigenH AI pricing works for healthcare practices: scoped by call volume, locations, and PMS connection, with a quote before commitment.",
};

const profiles = [
  {
    badge: "Most common starting point",
    title: "Single location",
    dek: "An independent practice with one front desk that wants every call answered and every appointment captured.",
    quote: "Custom quote after scoping",
    bullets: [
      "Every inbound call answered 24/7 — lunch, evenings, weekends",
      "Appointment scheduling, rescheduling, and recall follow-ups",
      "Scheduling inside your office-approved rules",
      "Practice-management connection confirmed during scoping",
      "Record of every call's intent, outcome, and next step",
    ],
    facts: [
      { label: "Locations", value: "1" },
      { label: "Calls answered", value: "All inbound, 24/7" },
      { label: "Setup & onboarding", value: "Discussed during scoping" },
    ],
  },
  {
    title: "2–3 locations",
    dek: "A small group coordinating providers, operatories, and hours across locations behind one call experience.",
    quote: "Custom quote after scoping",
    bullets: [
      "Everything in Single location, at each site",
      "Provider, operatory, visit-type, and hours rules per location",
      "Missed-call recovery and approved recall queues",
      "Staff handoff visibility across the group",
      "Implementation support for the approved rollout",
    ],
    facts: [
      { label: "Locations", value: "2–3" },
      { label: "Calls answered", value: "All inbound, 24/7" },
      { label: "Setup & onboarding", value: "Discussed during scoping" },
    ],
  },
  {
    title: "Larger groups",
    dek: "Groups beyond three locations, or any practice with non-standard technical, security, or contracting requirements.",
    quote: "Custom proposal after evaluation",
    bullets: [
      "Technical and workflow discovery",
      "Integration status confirmed before any proposal",
      "Deployment, permissions, and data review",
      "Security review and signed BAA before go-live",
      "Written scope separating available work from planned work",
    ],
    facts: [
      { label: "Locations", value: "4+ or non-standard" },
      { label: "Calls answered", value: "All inbound, 24/7" },
      { label: "Commercial terms", value: "Custom proposal" },
    ],
  },
];

const assumptions = [
  { label: "Inbound calls per business day", value: "30" },
  { label: "Calls unanswered — busy line, lunch, after hours", value: "20%" },
  { label: "Unanswered calls that were appointment-seeking", value: "60%" },
  { label: "Appointment-seeking callers never recovered", value: "40%" },
  { label: "Average production per appointment", value: "$250" },
  { label: "Business days per month", value: "20" },
];

const faqs = [
  {
    q: "Why is there no price list on this page?",
    a: "Because we have no published price points yet, and we will not invent them. Every quote is scoped to your call volume, number of locations, practice-management connection, and the level of implementation support you need — then put in writing. A number you see from us is a real quote, not marketing.",
  },
  {
    q: "Is there a setup or onboarding fee?",
    a: "Setup and onboarding are discussed during scoping, alongside the rest of the quote. We will not publish a figure here that is not real.",
  },
  {
    q: "Does EigenH AI work with my practice-management system?",
    a: "10 major US practice-management systems are live today through our NexHealth connection, including Open Dental, Dentrix, and Eaglesoft. Your specific system and setup are confirmed during scoping, before any proposal.",
  },
  {
    q: "What happens to calls after hours?",
    a: "EigenH AI answers around the clock — lunch hours, evenings, and weekends. It schedules within your office rules and routes urgent or complex calls to your team with the caller's context, following the escalation steps your office approves.",
  },
  {
    q: "Will EigenH AI sign a BAA?",
    a: "Yes. EigenH AI is HIPAA compliant as a business associate, and the Business Associate Agreement is signed during scoping — before your practice goes live and before any production PHI moves.",
  },
  {
    q: "What exactly is included today?",
    a: "The live capability is the Appointment, Follow-up, and Insurance agents: calls answered 24/7, scheduling and rescheduling, recall follow-ups, eligibility preparation scoped to the connections available to your practice, and a record of every call's intent, outcome, and next step. Reputation and payment agents are planned — they are not for sale, and no tier includes them.",
  },
  {
    q: "When do I see actual numbers?",
    a: "In your first scoping conversation. Quotes are written and itemized, and you review them before any commitment — if a number is not in writing, it is not a quote.",
  },
];

export default function PricingPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Pricing"
          title="Priced to your practice, stated in writing"
          dek="We scope every quote to your call volume, locations, practice-management connection, and the implementation support you need. You see the actual numbers in writing before you commit to anything."
        />
        <p className="mt-6 max-w-xl text-sm leading-relaxed text-secondary">
          No published price points yet — we would rather scope honestly than invent a number.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">How pricing works</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Three practice profiles, one honest answer on price
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          What changes between them is scope — locations, call volume, scheduling rules, and
          implementation support. What stays the same: a custom quote, in writing, after a scoping
          conversation.
        </p>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {profiles.map((profile) => (
            <article
              key={profile.title}
              className="flex flex-col rounded-2xl border border-primary/[0.06] bg-card p-5"
            >
              {profile.badge ? (
                <p className="text-[11px] font-medium uppercase tracking-wider text-secondary">
                  {profile.badge}
                </p>
              ) : null}
              <h3 className="font-display mt-2 text-2xl tracking-tight text-primary">
                {profile.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{profile.dek}</p>
              <p className="mt-4 text-sm font-medium text-primary">{profile.quote}</p>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-secondary">
                {profile.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <dl className="mt-6 space-y-2 border-t border-primary/10 pt-4 text-sm">
                {profile.facts.map((fact) => (
                  <div key={fact.label} className="flex justify-between gap-3">
                    <dt className="text-secondary">{fact.label}</dt>
                    <dd className="text-primary">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6">
                <PrimaryPill href="/contact">Talk to us</PrimaryPill>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-secondary">
          No published price points yet. Every quote is scoped to your practice and shared in writing
          before you commit.
        </p>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-secondary">
          Included capability today is the live Appointment, Follow-up, and Insurance agents.
          Reputation and payment agents are planned — no tier includes them.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">The other side of the math</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Size the phone gap before you price the fix
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Before you compare quotes, estimate what unanswered calls already cost. This is the
          illustrative model from our worked example — every input is a stated assumption for you to
          replace with your own numbers, not a benchmark.
        </p>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
            <p className="text-[13px] font-medium text-secondary">Illustrative assumptions</p>
            <dl className="mt-4 space-y-3">
              {assumptions.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4 text-sm">
                  <dt className="text-secondary">{row.label}</dt>
                  <dd className="font-medium text-primary">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
            <p className="text-[13px] font-medium text-secondary">What the model shows</p>
            <ul className="mt-4 space-y-2 text-sm text-secondary">
              <li>6 missed calls per business day</li>
              <li>1.44 lost appointments per day</li>
              <li>$360 in modeled lost production per day</li>
            </ul>
            <p className="font-display mt-8 text-5xl tracking-tight text-primary">$7,200</p>
            <p className="mt-2 text-sm text-secondary">
              modeled lost production per month — about $86,000 a year
            </p>
            <p className="mt-6 text-sm leading-relaxed text-secondary">
              Skeptical? Cut every assumption roughly in half and the model still comes to about
              $1,350 a month — over $16,000 a year.
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-2xl text-sm text-secondary">
          Illustrative model with stated assumptions. Not a measurement, a benchmark, or a promise of
          results.
        </p>
        <Link
          href="/blog/cost-of-a-missed-call-dental-practice"
          className="mt-4 inline-block text-sm text-primary/50 hover:text-primary"
        >
          Read the full worked model
        </Link>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">Before you ask</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Pricing questions, answered straight
        </h2>
        <div className="mt-10">
          <Faq items={faqs} />
        </div>
        <p className="mt-8 text-sm text-secondary">
          Something we didn&apos;t answer?{" "}
          <Link href="/contact" className="text-primary hover:underline">
            Ask our team.
          </Link>
        </p>
      </section>
    </>
  );
}
