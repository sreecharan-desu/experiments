import { EnrollCta } from "@/components/enroll-cta";
import { HeroOfferChip } from "@/components/hero-offer-chip";
import { HeroProof } from "@/components/hero-proof";
import { HeroTitle } from "@/components/hero-title";

const facts = [
  {
    kicker: "01",
    title: "Problem first",
    line: "Sit with it, then write the code.",
  },
  {
    kicker: "02",
    title: "Lifetime",
    line: "Access on the email you pay with.",
  },
  {
    kicker: "03",
    title: "Tinglish",
    line: "Telugu and English in one class.",
  },
  {
    kicker: "04",
    title: "Two courses",
    line: "dsa + dev, and ai/ml + dsa.",
  },
] as const;

export function Hero({
  coupon,
}: {
  coupon: { code: string; percent: number; limit: number } | null;
}) {
  return (
    <section className="relative isolate">
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pb-20 sm:pt-24">
        <div className="flex justify-center">
          <HeroOfferChip coupon={coupon} />
        </div>
        <div className="mt-16 sm:mt-20">
          <HeroTitle />
        </div>
        <p className="mx-auto mt-6 max-w-lg text-pretty text-base leading-[1.7] text-secondary sm:text-lg">
          Two tracks. Learn what you will be building in real companies, in our own mother tongue.
        </p>
        <HeroProof />
        <div className="mt-10 flex justify-center">
          <EnrollCta />
        </div>

        <ul className="mx-auto mt-20 grid max-w-6xl gap-3 text-left sm:grid-cols-2 lg:mt-24 lg:grid-cols-4">
          {facts.map((fact) => (
            <li key={fact.kicker} className="rounded-2xl bg-card px-5 py-6">
              <p className="font-mono text-[11px] tabular-nums tracking-[0.16em] text-primary/35">{fact.kicker}</p>
              <p className="mt-3 text-[17px] tracking-tight text-primary">{fact.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{fact.line}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
