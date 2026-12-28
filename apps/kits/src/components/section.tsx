import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SHELL, SECTION_PY } from "@/lib/layout";

type SectionProps = {
  id?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  eyebrow?: string;
};

export function Section({
  id,
  title,
  subtitle,
  children,
  className,
  eyebrow,
}: SectionProps) {
  return (
    <section
      id={id}
      className={cn("border-b border-line", SECTION_PY, className)}
    >
      <div className={SHELL}>
        <div className="mb-10 max-w-2xl sm:mb-12">
          {eyebrow && <p className="section-eyebrow">{eyebrow}</p>}
          <h2 className="text-[clamp(1.875rem,3.5vw,2.75rem)] font-extrabold tracking-[-0.035em] text-ink">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-3 text-[15px] leading-relaxed text-muted sm:text-[16px]">
              {subtitle}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

type FeatureCard = {
  title: string;
  description: string;
  items?: string[];
};

export function FeatureGrid({ cards }: { cards: FeatureCard[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, i) => (
        <article
          key={card.title}
          className="feature-card gp-lift hover:bg-paper"
          style={{ "--gp-i": i } as React.CSSProperties}
        >
          <h3 className="text-[15px] font-bold tracking-tight text-ink">
            {card.title}
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            {card.description}
          </p>
          {card.items && (
            <ul className="mt-4 space-y-2 text-[13px] text-muted">
              {card.items.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-ink/30" />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </div>
  );
}

export function SimpleFeatureGrid({ cards }: { cards: FeatureCard[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.title}
          className="feature-card feature-card--paper gp-lift"
        >
          <h3 className="text-[14px] font-bold tracking-tight text-ink">
            {card.title}
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            {card.description}
          </p>
        </article>
      ))}
    </div>
  );
}

type CtaBannerProps = {
  title: string;
  subtitle: string;
  href: string;
  buttonLabel: string;
  displayPrice?: string;
  compareAtPrice?: string | null;
  className?: string;
};

export function CtaBanner({
  title,
  subtitle,
  href,
  buttonLabel,
  displayPrice,
  compareAtPrice,
  className,
}: CtaBannerProps) {
  return (
    <section className={cn("cta-closing-section", className)}>
      <div className={SHELL}>
        <div className="cta-closing-card">
          <div className="cta-closing-copy">
            <p className="cta-closing-eyebrow">Ready to ship?</p>
            <h2 className="cta-closing-title">{title}</h2>
            <p className="cta-closing-subtitle">{subtitle}</p>
          </div>
          <div className="cta-closing-action">
            {displayPrice && (
              <div className="cta-closing-price">
                <span className="cta-closing-price-value">{displayPrice}</span>
                {compareAtPrice && (
                  <span className="cta-closing-price-compare">{compareAtPrice}</span>
                )}
              </div>
            )}
            <Link href={href} className="btn-primary btn-lg cta-closing-btn group">
              {buttonLabel}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <p className="cta-closing-note">One-time · lifetime library access</p>
          </div>
        </div>
      </div>
    </section>
  );
}
