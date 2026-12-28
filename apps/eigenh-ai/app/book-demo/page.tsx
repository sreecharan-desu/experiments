import type { Metadata } from "next";
import { site } from "@/lib/site";
import { PageHero, PrimaryPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "Book an EigenH AI Demo | Healthcare Practices",
  description:
    "Book a focused EigenH AI demo for patient calls, appointment requests, follow-up, analytics, and implementation fit.",
};

const bullets = [
  "Find where patient calls and appointment requests stop today.",
  "Map one appointment or follow-up workflow from start to staff handoff.",
  "Confirm the availability of the practice-management connection you need.",
  "Leave with a clear first workflow and the next implementation questions.",
];

export default function BookDemoPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow="EigenH AI Demo"
          title="See how EigenH AI would handle your front-desk workflow"
          dek="Bring the calls, appointment rules, follow-up queues, and systems that matter to your practice. We will show what EigenH AI can handle now and name what still needs staff."
        />
        <ul className="mt-8 max-w-2xl space-y-3 text-sm leading-relaxed text-secondary">
          {bullets.map((item) => (
            <li key={item} className="rounded-2xl border border-primary/[0.06] bg-card px-5 py-4">
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-secondary">Focused product walkthrough</p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Pick a time that works
        </h2>
        <div
          className="mt-10 overflow-hidden rounded-2xl border border-primary/[0.06] bg-card"
          aria-label="Pick a time that works"
        >
          <iframe
            title="Pick a time that works"
            src={site.calendlyEmbed}
            className="h-[720px] w-full"
          />
        </div>
        <div className="mt-8">
          <PrimaryPill href={site.calendly} external>
            Open the booking page
          </PrimaryPill>
        </div>
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-secondary">
          Please do not include medical information, patient records, insurance information, or other
          PHI when you book.
        </p>
      </section>
    </>
  );
}
