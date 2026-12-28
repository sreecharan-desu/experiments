import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { PageHero, PrimaryPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "Careers at EigenH AI | EigenH AI, Inc.",
  description:
    "EigenH AI, Inc. has no open roles right now. Open positions will be listed on this page. Until then, you can reach the team at support@eigenh.ai.",
};

export default function CareersPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6">
      <nav className="mb-10 flex flex-wrap gap-4 text-sm">
        <Link href="/company" className="text-primary/50 hover:text-primary">
          Company
        </Link>
        <Link href="/company/values" className="text-primary/50 hover:text-primary">
          Values
        </Link>
        <Link href="/company/careers" className="text-primary">
          Careers
        </Link>
        <Link href="/company/trust" className="text-primary/50 hover:text-primary">
          Security
        </Link>
      </nav>
      <PageHero
        title="Careers at EigenH AI"
        dek="EigenH AI, Inc. is not hiring at the moment. When a role opens, it will be listed on this page with the location and how to apply."
      />
      <p className="mt-6 text-sm text-secondary">
        Roles are listed here when they open · Updated August 2026
      </p>
      <div className="mt-10 max-w-2xl rounded-2xl border border-primary/[0.06] bg-card p-6">
        <p className="text-sm leading-relaxed text-secondary">
          There are no open positions at <span className="font-medium text-primary">{site.legalName}</span>{" "}
          right now. We would rather keep this page accurate than list roles that do not exist.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-secondary">
          When we hire, each role will appear here with a description, the location, and a way to
          apply.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-secondary">
          If you want to introduce yourself before then, email{" "}
          <a href={`mailto:${site.email}`} className="text-primary hover:underline">
            {site.email}
          </a>{" "}
          with a short note about the work you want to do and something you have built.
        </p>
      </div>
      <div className="mt-10">
        <PrimaryPill href="/contact">Contact the team</PrimaryPill>
      </div>
    </section>
  );
}
