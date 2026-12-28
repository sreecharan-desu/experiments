import type { Metadata } from "next";
import Link from "next/link";
import { agents, site } from "@/lib/site";
import { GhostPill, PageHero, PrimaryPill, StatusPill, Steps } from "@/components/ui";

export const metadata: Metadata = {
  title: "About EigenH AI | AI for Healthcare Practices",
  description:
    "Learn why EigenH AI is building practical patient-access software for independent practices, starting with appointments and follow-up.",
};

const facts = [
  {
    label: "Company",
    value: "EigenH AI, Inc. — a Delaware software company building AI patient-access software for healthcare practices",
  },
  {
    label: "First market",
    value: "Independent dental practices, 1–3 locations, United States",
  },
  {
    label: "Contact",
    value: "support@eigenh.ai — product, privacy, security, and commercial questions",
  },
];

const how = [
  {
    n: "01",
    title: "Start from a front-desk outcome",
    body: "Which calls go unanswered, which follow-up stalls — we move a number the office already understands.",
  },
  {
    n: "02",
    title: "Act only inside office rules",
    body: "Rules-based administrative work runs on its own. Judgment, urgency, and clinical questions stay with the practice.",
  },
  {
    n: "03",
    title: "Hand off with context",
    body: "When a person is needed, the conversation reaches staff with the reason and history attached.",
  },
  {
    n: "04",
    title: "Leave a reviewable record",
    body: "Every workflow ends in an outcome the team can check. That evidence decides what we improve next.",
  },
];

function CompanyNav() {
  return (
    <nav className="mb-10 flex flex-wrap gap-4 text-sm">
      <Link href="/company" className="text-primary">
        Company
      </Link>
      <Link href="/company/values" className="text-primary/50 hover:text-primary">
        Values
      </Link>
      <Link href="/company/careers" className="text-primary/50 hover:text-primary">
        Careers
      </Link>
      <Link href="/company/trust" className="text-primary/50 hover:text-primary">
        Security
      </Link>
    </nav>
  );
}

export default function CompanyPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <CompanyNav />
        <PageHero
          title="We build around the work a practice needs done"
          dek="EigenH AI, Inc. builds an intelligent front desk for independent healthcare practices — the calls, appointments, and follow-up work that keep the schedule moving."
        />
        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-secondary">
          EigenH AI, Inc. · The intelligent front desk for healthcare practices
        </p>
        <dl className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-secondary">
                {fact.label}
              </dt>
              <dd className="mt-2 text-sm font-medium leading-relaxed text-primary">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          One product, five agents
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          EigenH AI is the launched product, delivered by agents across the patient journey. Live
          means live; everything else is labeled planned — here and everywhere on this site.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <Link
              key={agent.slug}
              href={agent.href}
              className="rounded-2xl border border-primary/[0.06] bg-card p-5 transition-colors hover:border-primary/20"
            >
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xl tracking-tight text-primary">
                  {agent.name.replace("AI ", "")}
                </h3>
                <StatusPill status={agent.status === "live" ? "live" : "coming"} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{agent.dek}</p>
            </Link>
          ))}
          <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
            <h3 className="font-display text-xl tracking-tight text-primary">Shared context</h3>
            <p className="mt-2 text-sm leading-relaxed text-secondary">
              Each action tells the team what happened and what needs attention next — no rebuilding
              the story from separate tools.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">How we work</h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          EigenH AI automates administrative work. It does not diagnose, recommend treatment, or give
          clinical advice — and we do not present the roadmap as a finished product.
        </p>
        <div className="mt-10">
          <Steps items={how} />
        </div>
        <p className="mt-12 max-w-2xl text-sm leading-relaxed text-secondary">
          Registered corporate office: {site.legalName}, {site.address}. {site.addressNote}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PrimaryPill href="/contact">Talk to the team</PrimaryPill>
          <GhostPill href="/company/trust">Security & compliance</GhostPill>
        </div>
      </section>
    </>
  );
}
