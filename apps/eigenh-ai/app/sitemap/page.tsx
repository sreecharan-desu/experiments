import type { Metadata } from "next";
import Link from "next/link";
import { blogPosts } from "@/lib/site";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sitemap",
  description:
    "Index of every public page on EigenH AI — AI agents, specialties, features, pricing, blog, company, and legal.",
};

const groups = [
  {
    title: "Main pages",
    links: [
      { href: "/", label: "Home" },
      { href: "/analytics", label: "Analytics" },
      { href: "/book-demo", label: "Book a Demo" },
      { href: "/contact", label: "Contact" },
      { href: "/faq", label: "FAQ" },
      { href: "/pricing", label: "Pricing" },
      { href: "/schedule", label: "Schedule" },
    ],
  },
  {
    title: "AI Agents",
    links: [
      { href: "/agents", label: "AI Agents" },
      { href: "/agents/appointment-agent", label: "AI Appointment Agent" },
      { href: "/agents/appointment-agent/analytics", label: "AI Appointment Agent — Analytics" },
      { href: "/agents/follow-up-agent", label: "AI Follow-up Agent" },
      { href: "/agents/follow-up-agent/analytics", label: "AI Follow-up Agent — Analytics" },
      { href: "/agents/insurance-agent", label: "AI Insurance Agent" },
      { href: "/agents/insurance-agent/analytics", label: "AI Insurance Agent — Analytics" },
    ],
  },
  {
    title: "Features",
    links: [
      { href: "/features", label: "Features" },
      { href: "/features/communications", label: "Communications" },
      { href: "/features/schedules", label: "Schedules" },
    ],
  },
  {
    title: "Specialties",
    links: [
      { href: "/specialties", label: "Specialties" },
      { href: "/specialties/dental", label: "Dental" },
    ],
  },
  {
    title: "Blog",
    links: [
      { href: "/blog", label: "Blog" },
      ...[...blogPosts]
        .sort((a, b) => a.slug.localeCompare(b.slug))
        .map((post) => ({ href: `/blog/${post.slug}`, label: post.title })),
    ],
  },
  {
    title: "Tools",
    links: [
      { href: "/tools", label: "Tools" },
      { href: "/tools/recall-backlog", label: "Recall Backlog" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/company", label: "Company" },
      { href: "/company/careers", label: "Careers" },
      { href: "/company/trust", label: "Security" },
      { href: "/company/values", label: "Values" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/cookies", label: "Cookies" },
      { href: "/privacy-policy", label: "Privacy Policy" },
      { href: "/refund-policy", label: "Refund Policy" },
      { href: "/terms-of-use", label: "Terms of Use" },
    ],
  },
];

export default function SitemapPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6">
      <PageHero
        title="Sitemap"
        dek="Every public page on EigenH AI, grouped by section. Crawlers can use the XML sitemap instead."
      />
      <div className="mt-16 grid gap-12 md:grid-cols-2">
        {groups.map((group) => (
          <div key={group.title}>
            <h2 className="font-display text-2xl tracking-tight text-primary">{group.title}</h2>
            <ul className="mt-4 space-y-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-primary/50 hover:text-primary">
                    {link.label}
                    <span className="ml-2 text-xs text-secondary">{link.href}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-16 text-sm text-secondary">
        Search engines can read the machine-readable version at{" "}
        <Link href="/sitemap.xml" className="text-primary hover:underline">
          /sitemap.xml
        </Link>
        .
      </p>
    </section>
  );
}
