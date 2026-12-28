"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HeaderCtas } from "@/components/header-ctas";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { loadMe, subscribeMe } from "@/components/me";
import { KineticNavigation } from "@/components/ui/sterling-gate-kinetic-navigation";

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [isKineticMenuOpen, setIsKineticMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    function pull(force = false) {
      loadMe(force)
        .then((data) => {
          if (!cancelled) setSignedIn(Boolean(data.email));
        })
        .catch(() => {
          if (!cancelled) setSignedIn(false);
        });
    }

    pull();
    const unsubscribe = subscribeMe(() => pull());
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)]"
        style={{ background: "hsl(var(--site-header-bg))", backdropFilter: "blur(12px)" }}
      >
        <div className="mx-auto flex h-14 w-full min-w-0 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
          <Link href="/" aria-label="hackx home" className="min-w-0 shrink-0 text-[17px] leading-none sm:text-[22px]">
            <Logo />
          </Link>
          
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
            {/* Desktop Theme Toggle */}
            <ThemeToggle className="hidden size-9 text-primary/70 hover:text-primary sm:inline-flex" />
            
            {/* Enroll / Library CTA Button */}
            <HeaderCtas signedIn={signedIn} />

            {/* Desktop 'click me' trigger with underline */}
            <button
              onClick={() => setIsKineticMenuOpen(true)}
              className="hidden sm:inline-flex items-center text-sm font-medium text-primary hover:text-primary/80 underline underline-offset-4 decoration-primary/40 hover:decoration-primary transition-all duration-150 px-2 py-1 cursor-pointer"
              aria-label="Open menu"
            >
              click me
            </button>

            {/* Mobile Hamburger icon trigger */}
            <button
              onClick={() => setIsKineticMenuOpen(true)}
              className="flex sm:hidden size-9 items-center justify-center rounded-full text-primary hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer"
              aria-label="Open menu"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Kinetic Side Navigation Drawer */}
      <KineticNavigation isOpen={isKineticMenuOpen} onClose={() => setIsKineticMenuOpen(false)} />
    </>
  );
}
