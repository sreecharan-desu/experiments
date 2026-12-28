import Link from "next/link";
import { site } from "@/lib/site";
import { Logo } from "@/components/logo";

const columns = [
  {
    title: "Platform",
    links: [
      { href: "/agents", label: "AI Agents", hint: "The five agents" },
      { href: "/specialties/dental", label: "Dental", hint: "Live specialty" },
      { href: "/schedule", label: "Schedule", hint: "PMS and calendar sync" },
      { href: "/analytics", label: "Analytics", hint: "Front-desk visibility" },
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/faq", label: "FAQs" },
      { href: "/tools", label: "Tools" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/company", label: "About" },
      { href: "/company/values", label: "Values" },
      { href: "/company/careers", label: "Careers" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/company/trust", label: "Security & Compliance" },
      { href: "/privacy-policy", label: "Privacy Policy" },
      { href: "/cookies", label: "Cookie Policy" },
      { href: "/cookies#choices", label: "Your Privacy Choices" },
      { href: "/terms-of-use", label: "Terms of Use" },
      { href: "/refund-policy", label: "Refund Policy" },
      { href: "/sitemap", label: "Sitemap" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-primary/10">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr] lg:gap-12">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Logo />
              <span className="text-sm font-medium text-primary">EigenH</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm text-secondary sm:mt-4">{site.tagline}</p>
            <p className="mt-2 hidden max-w-sm text-sm leading-relaxed text-secondary sm:block">
              {site.footerDek}
            </p>
            <p className="mt-2 hidden max-w-sm text-xs text-secondary/80 sm:block">
              {site.footerMeta}
            </p>
            <Link
              href="/book-demo"
              className="mt-5 inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-background sm:mt-6"
            >
              Book a demo
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="text-xs font-medium uppercase tracking-wider text-secondary">
                  {col.title}
                </p>
                <ul className="mt-2.5 space-y-1.5 sm:mt-3 sm:space-y-2">
                  {col.links.map((link) => (
                    <li key={link.href + link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-primary/50 transition-colors duration-150 hover:text-primary"
                      >
                        {link.label}
                        {"hint" in link && link.hint ? (
                          <span className="mt-0.5 hidden text-xs text-secondary sm:block">
                            {link.hint}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 border-t border-primary/10 pt-6 sm:mt-14 sm:gap-8 sm:pt-8 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-secondary">Talk to us</p>
            <a href={`mailto:${site.email}`} className="mt-2 block text-sm text-primary/50 hover:text-primary">
              {site.email}
            </a>
            <a href={site.phoneHref} className="mt-1 block text-sm text-primary/50 hover:text-primary">
              {site.phone}
            </a>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-secondary">Follow us</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {site.social.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary/50 hover:text-primary"
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-1.5 text-xs text-secondary sm:mt-10 sm:space-y-2">
          <p>
            {site.legalName} · Registered corporate office: {site.address}
          </p>
          <p>© 2026 {site.legalName} All rights reserved.</p>
          <p className="hidden sm:block">
            EigenH AI is a product of {site.legalName}, a Delaware corporation.
          </p>
        </div>
      </div>
    </footer>
  );
}
