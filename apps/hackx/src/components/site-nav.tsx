"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { SignInButtons } from "@/components/sign-in-buttons";
import { useOwnedCourses } from "@/components/owned-courses";
import { courseNavLinks, NAV_LINKS } from "@/lib/nav";
import { dismissDetailsOnFocusLeave, useDismissDetails } from "@/components/dismiss-details";

function useHeaderLinks() {
  const pathname = usePathname();
  const owned = useOwnedCourses();
  if (pathname === "/") return NAV_LINKS;
  if (owned && owned.size > 0) return courseNavLinks(owned);
  return [];
}

export function SiteNav() {
  const pathname = usePathname();
  const links = useHeaderLinks();

  return (
    <nav aria-label="Site" className="hidden h-9 flex-1 items-center justify-center lg:flex">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            prefetch
            className={`flex h-9 items-center px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
              active ? "text-primary" : "text-primary/50 hover:text-primary"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SiteMobileNav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const links = useHeaderLinks();
  useDismissDetails(detailsRef, pathname);

  return (
    <details ref={detailsRef} className="relative lg:hidden" onBlur={dismissDetailsOnFocusLeave}>
      <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-full text-primary hover:bg-primary/[0.04] marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 [&::-webkit-details-marker]:hidden">
        <span className="sr-only">Menu</span>
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
        </svg>
      </summary>
      <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 rounded-xl border border-primary/[0.08] bg-card p-2 shadow-xl shadow-black/10">
        {links.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex h-10 items-center rounded-lg px-3 text-sm font-medium ${
                active ? "text-primary" : "text-secondary hover:bg-primary/[0.04] hover:text-primary"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
        <div className="mt-1 flex items-center justify-between gap-2 border-t border-primary/[0.06] px-2 py-2">
          <span className="text-xs text-secondary">Theme</span>
          <ThemeToggle className="size-8 text-primary/50 hover:text-primary" />
        </div>
        {!signedIn ? (
          <SignInButtons
            redirectTo={pathname.startsWith("/checkout") ? pathname : "/learn"}
            variant="menu"
          />
        ) : null}
      </div>
    </details>
  );
}
