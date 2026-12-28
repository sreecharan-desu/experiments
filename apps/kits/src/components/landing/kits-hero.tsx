import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { CREATOR_NAME, SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { SHELL } from "@/lib/layout";

type KitsHeroProps = {
  liveCount: number;
};

export function KitsHero({ liveCount }: KitsHeroProps) {
  return (
    <section className="hero">
      <div className="hero-glow pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="hero-mesh pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="hero-dot-grid pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden />

      <div className={`${SHELL} hero-shell`}>
        <div className="mx-auto max-w-3xl text-center">
          <div className="hero-badge landing-fade-up mx-auto w-fit">
            <Sparkles className="h-3.5 w-3.5 text-razorpay" strokeWidth={2} />
            {SITE_NAME} by {CREATOR_NAME}
          </div>

          <h1 className="hero-headline landing-fade-up landing-fade-up-delay-1 mt-6">
            <span className="hero-headline-line">Digital playbooks</span>
            <span className="hero-headline-line hero-headline-line--accent">
              for builders
            </span>
          </h1>

          <p className="hero-lede landing-fade-up landing-fade-up-delay-2 mx-auto max-w-xl">
            {SITE_TAGLINE} Templates, systems, and tools — pay once, ship forever.
          </p>

          <div className="landing-fade-up landing-fade-up-delay-3 mt-8 flex flex-col items-center gap-3">
            <Link href="/products" className="btn-primary btn-lg hero-cta">
              Browse all kits
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="hero-microcopy">
              {liveCount} {liveCount === 1 ? "kit" : "kits"} live · more shipping soon
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
