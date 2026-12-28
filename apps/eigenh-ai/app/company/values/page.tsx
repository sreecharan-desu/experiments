import type { Metadata } from "next";
import Link from "next/link";
import { GhostPill, PageHero, PrimaryPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "Our Core Values & Principles",
  description:
    "How EigenH AI approaches patient trust, useful automation, front-desk judgment, measurable outcomes, and responsible product claims.",
};

const principles = [
  {
    title: "Start with an outcome",
    body: "We don't sell an AI story — we move a number the office already understands: calls answered, requests completed, unresolved work reduced.",
  },
  {
    title: "Staff keep the judgment",
    body: "EigenH AI handles approved administrative work. Urgent situations, exceptions, clinical questions, and empathy stay with your team.",
  },
  {
    title: "Clear beats clever",
    body: "Staff can see what the agent understood, what it did, and what needs attention next — no hidden rules, no vague outcome labels.",
  },
  {
    title: "Patient trust is part of the workflow",
    body: "Automation still speaks for the practice: calm conversations, clear next steps, and handoffs that respect the patient's situation.",
  },
  {
    title: "Reliability before breadth",
    body: "We start with a narrow workflow, test it against your rules, and expand only when the current work is dependable.",
  },
  {
    title: "Measure the work, then improve it",
    body: "Every workflow leaves a reviewable outcome — what was completed, what was handed to staff, and where patients still fall out.",
  },
];

export default function ValuesPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <nav className="mb-10 flex flex-wrap gap-4 text-sm">
          <Link href="/company" className="text-primary/50 hover:text-primary">
            Company
          </Link>
          <Link href="/company/values" className="text-primary">
            Values
          </Link>
          <Link href="/company/careers" className="text-primary/50 hover:text-primary">
            Careers
          </Link>
          <Link href="/company/trust" className="text-primary/50 hover:text-primary">
            Security
          </Link>
        </nav>
        <PageHero
          eyebrow="Our Values"
          title="Automation should earn the trust of the people using it"
          dek="We build EigenH AI to support front-desk teams, respect patient trust, and make every automated action clear enough to review."
        />
        <p className="mt-6 text-sm text-secondary">How we decide what to build · Updated July 2026</p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          Six principles we build by
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {principles.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-2xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap gap-3">
          <PrimaryPill href="/agents">See how EigenH AI works</PrimaryPill>
          <GhostPill href="/contact">Talk to us</GhostPill>
        </div>
      </section>
    </>
  );
}
