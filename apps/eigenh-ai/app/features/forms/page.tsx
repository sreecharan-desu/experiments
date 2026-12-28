import type { Metadata } from "next";
import Link from "next/link";
import { GhostPill, MoreCue, PageHero, PrimaryPill, StatusPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "Planned Intake & Forms Features",
  description:
    "Explore EigenH AI's planned forms capability for practices — pre-visit intake, digital paperwork, and staff review of missing information.",
};

const intended = [
  "Request intake details and required paperwork before the visit",
  "Digital collection instead of clipboard-and-transcribe at check-in",
  "Attach a completion status to the upcoming visit",
  "Flag missing, inconsistent, or time-sensitive information",
  "Send exceptions to staff with the reason",
  "Preserve a reviewable record of what was collected and when",
];

export default function FormsPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="Forms"
          title="Collect pre-visit paperwork before the patient arrives"
          dek="A planned capability for requesting intake details and required paperwork ahead of the visit, with staff review of anything missing or inconsistent."
          actions={
            <>
              <StatusPill status="coming" />
              <PrimaryPill href="/contact">Discuss your intake workflow</PrimaryPill>
              <GhostPill href="/features">See what is live today</GhostPill>
            </>
          }
        />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Planned capability
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          Paperwork that arrives with the patient creates work at the busiest moment of the visit.
          EigenH AI is planning a Forms capability that collects intake details and required
          paperwork earlier and gives staff a clear view of what is still missing. This page
          describes product direction — Forms is not delivered by a live agent today and is not
          presented as generally available.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What the planned capability is intended to handle
        </h2>
        <ul className="mt-10 grid gap-3 md:grid-cols-2">
          {intended.map((item) => (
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
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          How it relates to the current platform
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          The appointment already contains the patient, provider, date, and visit context, so
          pre-visit collection belongs in the same workflow that booked the visit. The Insurance
          Agent already prepares eligibility work today; asking patients for missing insurance
          details before the visit is planned alongside Forms, and both keep their planned label
          until they ship.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          What stays with staff
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
          Collected information would be prepared for staff review, not silently filed. The practice
          remains responsible for verifying information, patient communication, and any decision that
          requires judgment. If pre-visit collection is a major source of front-desk work for your
          office, tell us about your intake workflow.
        </p>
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
            href="/features/communications"
            className="group rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
          >
            <h3 className="font-display text-xl tracking-tight text-primary">Communications</h3>
            <p className="mt-2 text-sm text-secondary">
              Every call answered, every outcome recorded
            </p>
            <MoreCue>Learn more</MoreCue>
          </Link>
        </div>
      </section>
    </>
  );
}
