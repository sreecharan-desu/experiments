import type { Metadata } from "next";
import Link from "next/link";
import { pmsSystems } from "@/lib/site";
import { Faq, GhostPill, PageHero, PrimaryPill, StatusPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "Dental Specialty & PMS Integrations | EigenH AI Specialties",
  description:
    "See how EigenH AI connects with Open Dental, Dentrix, Eaglesoft, and Curve Dental for scheduling, recall, patient calls, and emergency triage.",
};

const pipeline = [
  {
    title: "Ophthalmology practices",
    dek: "Fill exam slots and work the waitlist",
    body: "High throughput and annual recalls, where a missed call is a missed exam.",
    status: "coming" as const,
  },
  {
    title: "Nephrology practices",
    dek: "Coordinate recurring visits",
    body: "Recurring dialysis and lab visits that need frequent, reliable follow-up and reminders.",
    status: "planned" as const,
  },
  {
    title: "Medspa & aesthetics practices",
    dek: "Keep consultations and treatment series on schedule",
    body: "High-value consultations and recurring treatment series, where a no-show costs real revenue.",
    status: "planned" as const,
  },
  {
    title: "Dermatology practices",
    dek: "Capture every inquiry",
    body: "Cosmetic and medical demand arriving together, with cancellations that need filling fast.",
    status: "planned" as const,
  },
  {
    title: "Primary care practices",
    dek: "Answer, triage, and book around the clock",
    body: "Steady inbound and preventive recall across a broad patient panel.",
    status: "planned" as const,
  },
];

const faqs = [
  {
    q: "Why does specialty matter for an AI front desk?",
    a: "A generic answering service treats every call the same way; a front desk does not. The words patients use, the rules staff follow, and what counts as success differ by specialty — in dental that means recall lists, the doctor's column, and the slot held for the emergency that always comes. That is the difference between answering the phone and moving the schedule.",
  },
  {
    q: "What does it take for a specialty to go live?",
    a: "Three things have to be true: the workflows are understood, the integrations exist, and practices in that specialty are running it — not a demo of it. Until all three hold, the specialty stays marked as planned. We would rather list fewer specialties honestly than imply depth we cannot show.",
  },
  {
    q: "What does \"live\" mean for dental?",
    a: "The workflows were built around dental calls, not a generic script pointed at a dental office. Scheduling writes through NexHealth into the practice-management systems listed on this page, so a scheduled visit is a real appointment in your schedule. And every call ends with an intent, outcome, transcript, and next step your team can review.",
  },
  {
    q: "Does EigenH AI verify insurance eligibility today?",
    a: "The Insurance Agent prepares eligibility work and sends missing or uncertain coverage details to staff. Eligibility runs through Stedi in production today; every other connection carries its own status label — DentalXChange is in sandbox — so nothing is claimed live before it is, and the agent never guesses at benefits.",
  },
  {
    q: "My specialty is listed as planned — what does that mean?",
    a: "It means we have not shipped it yet, not that it is unsupported forever. The underlying agents are the same; the specialty work is the workflows, the integrations, and the proof. If you run a practice in a planned specialty, tell us about the workflow — early practices shape what gets built next.",
  },
];

export default function SpecialtiesPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Specialties · Dental is live"
          title="Built around the way your specialty runs"
          dek="The vocabulary, the scheduling rules, and what counts as an emergency all change by vertical. EigenH AI goes deep on one at a time — and calls it live only when the workflows, the integrations, and the proof are real."
          actions={
            <>
              <PrimaryPill href="/specialties/dental">See EigenH AI for dental</PrimaryPill>
              <GhostPill href="/book-demo">Book a demo</GhostPill>
            </>
          }
        />
        <Link
          href="/specialties/dental"
          className="mt-10 block rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
        >
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl tracking-tight text-primary">Dental</h2>
            <StatusPill status="live" />
          </div>
          <p className="mt-2 text-sm text-secondary">Recall, new patients, and emergencies — covered</p>
        </Link>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">In the pipeline</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          The others, honestly labeled
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          No page, no route, and nothing claimed until the workflows, the integrations, and the proof
          are real. If you run one of these, tell us about the workflow — early practices shape what
          gets built next.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pipeline.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
                <StatusPill status={item.status} />
              </div>
              <p className="mt-2 text-sm font-medium text-primary">{item.dek}</p>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">Integrations</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          It has to write to the schedule, or it is a message pad.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          10 major practice-management systems are live today through NexHealth — an appointment made
          at 9pm is in your schedule, not a note for someone to key in.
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
        <p className="mt-4 text-sm text-secondary">Live Working in production today</p>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-secondary">
          Insurance eligibility is separate work: Stedi is live in production, and every other
          connection carries its own status label.
        </p>
        <Link
          href="/specialties/dental"
          className="mt-4 inline-block text-sm text-primary/50 hover:text-primary"
        >
          See the full integration picture
        </Link>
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
        <p className="text-[13px] font-medium text-secondary">FAQ</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary sm:text-5xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-10">
          <Faq items={faqs} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          See it for your practice.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          A demo walks one of your real calls end to end — request, schedule write, and the record
          your team reviews after.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PrimaryPill href="/specialties/dental">See EigenH AI for dental</PrimaryPill>
          <GhostPill href="/book-demo">Book a demo</GhostPill>
        </div>
      </section>
    </>
  );
}
