"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { ownsAllCourses, useOwnedCourses } from "@/components/owned-courses";
import { ThemeToggle } from "@/components/theme-toggle";
import { courseNavLinks, NAV_LINKS } from "@/lib/nav";

const LINKEDIN = "https://www.linkedin.com/company/hackx-wtf/";

function FooterEnroll() {
  const owned = useOwnedCourses();
  if (ownsAllCourses(owned)) {
    return (
      <Link href="/learn" className="text-sm text-primary/50 transition-colors duration-150 hover:text-primary">
        Library
      </Link>
    );
  }
  return (
    <Link href="/checkout" className="text-sm text-primary/50 transition-colors duration-150 hover:text-primary">
      Enroll
    </Link>
  );
}

function footerColumns(owned: ReturnType<typeof useOwnedCourses>) {
  const courses = owned && owned.size > 0 ? courseNavLinks(owned) : [
    { href: "/courses/dsa-dev", label: "dsa + dev" },
    { href: "/courses/aiml-dsa", label: "ai/ml + dsa" },
  ];
  const learn =
    owned && owned.size > 0
      ? [{ href: "/learn", label: "Library" }]
      : [
          ...NAV_LINKS.map((link) => ({ href: link.href, label: link.label })),
          { href: "/learn", label: "Library" },
        ];
  return [
    { title: "Courses", links: courses },
    { title: "Learn", links: learn },
    {
      title: "Legal",
      links: [
        { href: "/terms", label: "Terms" },
        { href: "/privacy", label: "Privacy" },
        { href: "/refund", label: "Refunds" },
      ],
    },
  ];
}

export function SiteFooter() {
  const owned = useOwnedCourses();
  const columns = footerColumns(owned);

  return (
    <footer className="border-t border-primary/[0.06] px-4 py-16 pb-[max(4rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-12 lg:grid-cols-[1.2fr_2fr]">
        <div>
          <Logo withWtf className="text-[20px]" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-secondary">
            we teach the best of dsa, development, and ai/ml. the stuff you actually need to build.
          </p>
          <a
            href={LINKEDIN}
            target="_blank"
            rel="noreferrer"
            aria-label="hackx on LinkedIn"
            className="mt-6 inline-flex size-10 items-center justify-center rounded-full text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)] transition-colors duration-150 hover:bg-primary/[0.04]"
          >
            <LinkedInIcon />
          </a>
          <p className="mt-8 text-xs text-primary/50">© {new Date().getFullYear()} hackx.wtf</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-sm font-medium text-primary">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-primary/50 transition-colors duration-150 hover:text-primary">
                      {link.label}
                    </Link>
                  </li>
                ))}
                {col.title === "Courses" ? (
                  <li>
                    <FooterEnroll />
                  </li>
                ) : null}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-12 flex w-full max-w-7xl min-w-0 items-center justify-end">
        <ThemeToggle />
      </div>
    </footer>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0Z" />
    </svg>
  );
}
