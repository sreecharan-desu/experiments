import Link from "next/link";
import type { AnalyticsPage } from "@/lib/content/analytics";
import { Faq, GhostPill, PageHero, PrimaryPill, Steps } from "@/components/ui";
import { AnalyticsBoard } from "@/components/mocks";

export function AnalyticsView({ data }: { data: AnalyticsPage }) {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <PageHero
          eyebrow={data.eyebrow}
          title={data.h1}
          dek={data.dek}
          actions={
            <>
              <PrimaryPill href="/book-demo">Book a demo</PrimaryPill>
              <GhostPill href={data.aboutHref}>{data.aboutLabel}</GhostPill>
            </>
          }
        />
        <div className="mt-12">
          <AnalyticsBoard rows={data.rows} />
          <p className="mt-4 max-w-3xl text-sm text-secondary">{data.disclaimer}</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary">{data.howTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg text-secondary">{data.howDek}</p>
        <div className="mt-10">
          <Steps items={data.how} />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary">{data.reviewTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg text-secondary">{data.reviewDek}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.review.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary">{data.honestTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg text-secondary">{data.honestDek}</p>
        <p className="mt-3 text-sm text-secondary">
          Security and privacy questions belong in the{" "}
          <Link href="/company/trust" className="text-primary hover:underline">
            Security & Compliance
          </Link>{" "}
          review on the trust page.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {data.honest.map((item) => (
            <div key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
              <h3 className="font-display text-xl tracking-tight text-primary">{item.title}</h3>
              <p className="mt-2 text-sm text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary">Frequently Asked Questions</h2>
        <div className="mt-10">
          <Faq items={data.faqs} />
        </div>
      </section>
    </>
  );
}
