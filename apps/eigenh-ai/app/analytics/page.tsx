import type { Metadata } from "next";
import Link from "next/link";
import { agents } from "@/lib/site";
import { Faq, GhostPill, PageHero, PrimaryPill, StatusPill, Steps } from "@/components/ui";
import { AnalyticsBoard } from "@/components/mocks";

export const metadata: Metadata = {
  title: "Healthcare Front-Desk Call Analytics",
  description:
    "Track patient call intent, appointment outcomes, missed-call recovery, follow-up status, and staff handoffs with EigenH AI.",
};

const rows = [
  {
    label: "Calls answered",
    trend: "+9% vs July",
    value: "1,284",
    caption: "Every call, by time of day and reason.",
  },
  {
    label: "Visits booked",
    trend: "+7% vs July",
    value: "306",
    caption: "Requests that entered the schedule.",
  },
  {
    label: "Recall visits completed",
    trend: "+12% vs July",
    value: "92",
    caption: "Outreach that ended in a visit.",
  },
  {
    label: "Handoffs to staff",
    trend: "By design",
    value: "141",
    caption: "Routed to a person, with context.",
  },
];

const how = [
  {
    n: "01",
    title: "Intent",
    body: "Why the patient called: a new appointment, a change, a cancellation, recall, billing, or the office itself.",
  },
  {
    n: "02",
    title: "Action",
    body: "What EigenH AI did within the approved rules — a completed administrative action, or information captured for staff.",
  },
  {
    n: "03",
    title: "Outcome",
    body: "Scheduled, changed, stopped, or needs review. Clear labels keep activity from being confused with progress.",
  },
  {
    n: "04",
    title: "Next step",
    body: "If the workflow is not complete, the team knows who needs attention and why.",
  },
];

const review = [
  { title: "Call volume", body: "Every answered call, by time of day and reason." },
  { title: "Appointment outcomes", body: "Scheduled, changed, cancelled, or handed to staff." },
  { title: "After-hours and overflow", body: "Demand that arrives when nobody can answer the phone." },
  { title: "Missed calls in follow-up", body: "Missed calls added to a worked outreach queue." },
  { title: "Recall and outreach status", body: "Where each approved workflow stands, patient by patient." },
  {
    title: "Incomplete and unresolved work",
    body: "Requests that could not be completed — and what still needs a person.",
  },
];

const honest = [
  {
    title: "No revenue promises",
    body: "Outcome records, never recovered-revenue estimates presented as fact.",
  },
  {
    title: "No PII in marketing analytics",
    body: "No patient data, health details, phone numbers, insurance IDs, or free text — ever.",
  },
  {
    title: "Methodology before proof",
    body: "Public outcome numbers require a defined methodology and customer approval first.",
  },
  {
    title: "Configuration decides the fields",
    body: "Available views, search, and scope depend on the approved workflow and permissions.",
  },
];

const patterns = [
  { title: "After-hours requests", body: "Appointment demand arriving while the office is closed." },
  { title: "Peak-hour pressure", body: "The periods when staff cannot answer every call." },
  { title: "Exception-prone visit types", body: "The visit types that create frequent staff exceptions." },
  { title: "Cancellations without follow-up", body: "Openings left behind when plans change." },
  { title: "Recall lists that stall", body: "Outreach with low response or unresolved questions." },
];

const faqs = [
  {
    q: "Can staff search individual interactions?",
    a: "Available review and search fields depend on the product configuration and user permissions. We confirm the approved view during implementation.",
  },
  {
    q: "Does Analytics calculate recovered revenue?",
    a: "It reports operational outcomes. A practice may apply its own financial assumptions, but EigenH AI should not present unsupported estimates as realized revenue.",
  },
  {
    q: "Can we compare locations or teams?",
    a: "Reporting scope depends on the deployment and permissions. We confirm single-location and group requirements during evaluation.",
  },
];

export default function AnalyticsPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Front-Desk Analytics"
          title="See which patient calls move forward and which still need staff"
          dek="Review call intent, appointment outcomes, follow-up status, and handoffs so owners and office managers can see where patient opportunities stop."
          actions={
            <>
              <PrimaryPill href="/book-demo">Book an analytics walkthrough</PrimaryPill>
              <GhostPill href="/agents">See the EigenH AI workflow</GhostPill>
            </>
          }
        />
        <div className="mt-12">
          <AnalyticsBoard rows={rows} />
          <p className="mt-4 max-w-3xl text-sm text-secondary">
            Illustrative sample values, not live practice data. EigenH AI reports operational records
            for your practice — it does not promise these numbers, and revenue impact stays yours to
            model.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Measurement by agent
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Every agent is measured the same way — intent, action, outcome, next step — but each one
          reports the records that matter to its workflow. Open an agent to see its board.
        </p>
        <div className="mt-10 grid gap-3">
          {agents.map((agent) => (
            <Link
              key={agent.slug}
              href={agent.analyticsHref ?? agent.href}
              className="flex items-center justify-between rounded-xl border border-primary/[0.06] bg-card px-4 py-3 transition-colors hover:bg-primary/[0.02]"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-primary">{agent.name}</p>
                  {agent.status === "planned" ? <StatusPill status="coming" /> : null}
                </div>
                <p className="text-sm text-secondary">{agent.tagline}</p>
              </div>
              <span className="text-sm text-secondary">How it&apos;s measured</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Follow the patient opportunity to an outcome
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Thirty answered calls may produce appointments, reschedules, questions for staff, or no
          completed action. A useful dashboard separates those outcomes — every handled conversation
          becomes an operational record with four parts.
        </p>
        <div className="mt-10">
          <Steps items={how} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What the practice can review
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          The exact fields depend on the approved workflow and product configuration — these are the
          views the record system is built around.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {review.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Your numbers stay honest
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          EigenH AI does not turn every answered call into a revenue claim, and website analytics
          never capture patient information. Operational records are the product; the financial
          assumptions applied to them stay yours.
        </p>
        <p className="mt-3 max-w-2xl text-sm text-secondary">
          Security and privacy questions belong in the{" "}
          <Link href="/company/trust" className="text-primary hover:underline">
            Security & Compliance
          </Link>{" "}
          review on the trust page.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {honest.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Find where the front desk needs support
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          Call patterns reveal demand the schedule alone does not show:
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {patterns.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-secondary">
          These patterns help the practice adjust rules, staffing, and follow-up. They do not prove a
          financial result on their own.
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
