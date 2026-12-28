import type { Metadata } from "next";
import Link from "next/link";
import { agents } from "@/lib/site";
import { Faq, GhostPill, PageHero, PrimaryPill, StatusPill } from "@/components/ui";
import { AgentShowcase } from "@/components/mocks";

export const metadata: Metadata = {
  title: "AI Agents for Healthcare Practices",
  description:
    "See how EigenH AI connects appointment, follow-up, and insurance work today with planned reputation and payment agents for healthcare practices.",
};

const first = agents.filter((a) => a.status === "live");
const next = agents.filter((a) => a.status === "planned");

const faqs = [
  {
    q: "Is every agent available now?",
    a: "No. Appointment, Follow-up, and Insurance are live and are the current entry focus. Reputation and Payment are planned. We will update each page as availability changes.",
  },
  {
    q: "Does EigenH AI replace the front desk?",
    a: "No. The agents handle approved administrative work and pass exceptions to staff with context. Practice teams keep responsibility for clinical judgment, urgent situations, permissions, and workflow rules.",
  },
  {
    q: "Can the agents connect to our practice-management system?",
    a: "Connection options depend on the system, the workflow, and the stage of the deployment. We confirm whether an integration is available, in pilot, planned, or custom during evaluation.",
  },
];

const measure = [
  "Patient calls answered and reasons for calling",
  "Appointment requests completed, changed, cancelled, or handed to staff",
  "Missed calls and recall opportunities worked",
  "Follow-up attempts, patient responses, and unresolved tasks",
  "Workload that still needs a front-desk decision",
];

export default function AgentsPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="EigenH AI Patient Journey OS"
          title="AI agents that keep the patient journey moving"
          dek="Start with appointment, follow-up, and insurance work today, then extend the same patient context into reputation and payments as those agents become available."
        />
        <div className="mt-12">
          <AgentShowcase />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Start where the schedule loses patients
        </h2>
        <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          Most practices do not need five new systems. They need missed calls answered, appointment
          requests handled, and follow-up work completed without adding another queue for staff.
        </p>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          EigenH AI starts with the Appointment, Follow-up, and Insurance agents. They handle the
          front-desk moments that decide whether a patient enters the schedule, returns for care, or
          disappears after one unanswered call.
        </p>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          Reputation and Payment are the planned next stages. They are shown here so practices can
          understand the direction of the platform without mistaking the roadmap for current
          availability.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          One patient context, carried forward
        </h2>
        <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          A patient journey does not reset after each interaction. The reason for the call affects the
          appointment. The appointment affects insurance work and later follow-up. A concern raised
          after care should reach staff before a review request goes out.
        </p>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          The EigenH AI platform is designed to carry that context forward so each approved action
          starts with what the practice already knows. Staff should not have to piece the story
          together from separate call logs, reminder tools, and payment notes.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What you can put to work first
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {first.map((agent) => (
            <Link
              key={agent.slug}
              href={agent.href}
              className="rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
            >
              <div className="flex items-center gap-2">
                <h3 className="font-display text-2xl tracking-tight text-primary">
                  {agent.slug === "appointment-agent"
                    ? "Appointment"
                    : agent.slug === "follow-up-agent"
                      ? "Follow-up"
                      : "Insurance"}
                </h3>
                <StatusPill status="live" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-secondary">
                {agent.slug === "appointment-agent"
                  ? "Answer calls, capture the patient’s intent, and move appointment requests forward using office rules for providers, operatories, hours, visit types, and escalation."
                  : agent.slug === "follow-up-agent"
                    ? "Work missed calls, recall, and approved patient outreach with a visible status for every attempt and a clear staff handoff when the workflow needs judgment."
                    : "Collect coverage details, prepare eligibility work ahead of the visit, and send missing or uncertain items to staff. Connection options are confirmed and labelled during evaluation."}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What comes next
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {next.map((agent) => (
            <Link
              key={agent.slug}
              href={agent.href}
              className="rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
            >
              <div className="flex items-center gap-2">
                <h3 className="font-display text-2xl tracking-tight text-primary">
                  {agent.slug === "reputation-agent" ? "Reputation" : "Payment"}
                </h3>
                <StatusPill status="coming" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-secondary">
                {agent.slug === "reputation-agent"
                  ? "Planned follow-up that asks for patient feedback at the right time and routes concerns to the practice before requesting a public review."
                  : "Planned balance reminders and payment follow-up that give patients a clear next step while sending disputes and sensitive questions to staff."}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Built around the team already running the office
        </h2>
        <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          EigenH AI handles repetitive, rules-based work. The front desk keeps control of exceptions,
          urgent situations, clinical questions, and the patient conversations that need empathy or
          judgment.
        </p>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          Each workflow should tell staff what happened, what the agent did, and what needs attention
          next. The goal is a calmer worklist and a fuller schedule, not an invisible automation
          layer that leaves the team guessing.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What a practice can measure
        </h2>
        <ul className="mt-10 grid gap-3 md:grid-cols-2">
          {measure.map((item) => (
            <li
              key={item}
              className="rounded-2xl border border-primary/[0.06] bg-card px-5 py-4 text-sm leading-relaxed text-primary"
            >
              {item}
            </li>
          ))}
        </ul>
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
        <div className="flex flex-wrap gap-3">
          <PrimaryPill href="/specialties/dental">See EigenH AI for dental</PrimaryPill>
          <GhostPill href="/book-demo">Book a demo</GhostPill>
        </div>
      </section>
    </>
  );
}
