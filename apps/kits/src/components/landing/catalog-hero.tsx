import { FileText, Layers, LayoutGrid, Sparkles } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";
import { SHELL } from "@/lib/layout";

type CatalogHeroProps = {
  liveCount: number;
  ownedCount?: number;
  upcomingCount: number;
};

export function CatalogHero({
  liveCount,
  ownedCount = 0,
  upcomingCount,
}: CatalogHeroProps) {
  return (
    <section className="hero catalog-hero">
      <div className="hero-glow pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="hero-mesh pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="hero-dot-grid pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden />

      <div className="catalog-hero-art pointer-events-none absolute inset-0 -z-[1]" aria-hidden>
        <div className="catalog-hero-card catalog-hero-card--1">
          <Layers className="h-5 w-5 text-razorpay/70" strokeWidth={1.75} />
          <span className="catalog-hero-card-bar" />
          <span className="catalog-hero-card-bar catalog-hero-card-bar--short" />
        </div>
        <div className="catalog-hero-card catalog-hero-card--2">
          <FileText className="h-5 w-5 text-razorpay/60" strokeWidth={1.75} />
          <span className="catalog-hero-card-bar" />
          <span className="catalog-hero-card-bar catalog-hero-card-bar--short" />
        </div>
        <div className="catalog-hero-card catalog-hero-card--3">
          <Sparkles className="h-4 w-4 text-muted-2" strokeWidth={1.75} />
          <span className="catalog-hero-card-bar catalog-hero-card-bar--muted" />
        </div>
        <div className="catalog-hero-orb catalog-hero-orb--1" />
        <div className="catalog-hero-orb catalog-hero-orb--2" />
      </div>

      <div className={`${SHELL} hero-shell`}>
        <div className="catalog-hero-copy mx-auto max-w-2xl text-center">
          <div className="hero-badge landing-fade-up mx-auto w-fit">
            <LayoutGrid className="h-3.5 w-3.5 text-razorpay" strokeWidth={2} />
            {SITE_NAME} catalog
          </div>

          <h1 className="hero-headline landing-fade-up landing-fade-up-delay-1 mt-5 text-[clamp(2rem,5vw,3.25rem)]">
            <span className="hero-headline-line">All products</span>
          </h1>

          <p className="hero-lede landing-fade-up landing-fade-up-delay-2 mx-auto mt-4 max-w-lg text-[15px] sm:text-[16px]">
            Live kits you can buy today — plus what&apos;s shipping next on {SITE_NAME}.
          </p>

          <p className="landing-fade-up landing-fade-up-delay-3 mt-5 text-[12px] font-medium text-muted-2">
            {ownedCount > 0 && (
              <>
                {ownedCount} owned
                <span className="mx-2 text-line-strong">·</span>
              </>
            )}
            {liveCount} to buy
            {upcomingCount > 0 && (
              <>
                <span className="mx-2 text-line-strong">·</span>
                {upcomingCount} in pipeline
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
