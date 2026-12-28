import Link from "next/link";
import type { AgentPage } from "@/lib/content/agents";
import { agents } from "@/lib/site";
import { ArrowIcon, Faq, GhostPill, PageHero, PrimaryPill, StatusPill, Steps } from "@/components/ui";
import { WorkflowMock } from "@/components/mocks";

export function AgentView({ data }: { data: AgentPage }) {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow={data.eyebrow}
          title={data.h1}
          dek={data.dek}
          actions={
            <>
              {data.planned ? <StatusPill status="coming" /> : <StatusPill status="live" />}
              <PrimaryPill href={data.primary.href}>{data.primary.label}</PrimaryPill>
              <GhostPill href={data.secondary.href}>{data.secondary.label}</GhostPill>
            </>
          }
        />
        <div className="mt-12" aria-label={data.workflowAria}>
          <WorkflowMock title={data.workflowTitle} steps={data.workflowSteps} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">{data.howTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg text-secondary">{data.howDek}</p>
        <div className="mt-10">
          <Steps items={data.how} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">{data.handlesTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg text-secondary">{data.handlesDek}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.handles.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">{data.controlTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg text-secondary">{data.controlDek}</p>
        <p className="mt-3 max-w-2xl text-sm text-secondary">{data.controlNote}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {data.control.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">{data.measureTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg text-secondary">{data.measureDek}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.measure.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-2xl text-sm text-secondary">{data.measureNote}</p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary">Frequently Asked Questions</h2>
        <div className="mt-10">
          <Faq items={data.faqs} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-3xl tracking-tight text-primary">The rest of the lineup</h2>
        <div className="mt-8 grid gap-3">
          {agents
            .filter((a) => a.slug !== data.slug)
            .map((a) => (
              <Link
                key={a.slug}
                href={a.href}
                className="flex items-center justify-between rounded-xl border border-primary/[0.06] bg-card px-4 py-3 transition-colors hover:bg-primary/[0.02]"
              >
                <div>
                  <p className="text-sm font-medium text-primary">{a.name}</p>
                  <p className="text-sm text-secondary">{a.tagline}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm text-secondary">
                  {a.status === "planned" ? "Coming soon · " : ""}Learn more
                  <ArrowIcon />
                </span>
              </Link>
            ))}
        </div>
      </section>
    </>
  );
}
