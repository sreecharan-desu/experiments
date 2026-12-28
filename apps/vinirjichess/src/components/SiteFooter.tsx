"use client";

import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { useAuth } from "@/context/AuthContext";

const COLUMNS = [
  {
    title: "Play",
    links: [
      { href: "/play", label: "Choose a game" },
      { href: "/play/computer", label: "Play the computer" },
      { href: "/play/analysis", label: "Analysis board" },
    ],
  },
  {
    title: "Train",
    links: [
      { href: "/puzzles", label: "Puzzles" },
      { href: "/puzzles/daily", label: "Today’s tactic" },
      { href: "/learn", label: "Lessons" },
      { href: "/lab", label: "Training Lab" },
      { href: "/lab/coordinates", label: "Coordinates" },
      { href: "/lab/mate-in-one", label: "Mate in one" },
      { href: "/lab/mate-in-two", label: "Mate in two" },
      { href: "/lab/vinirji-storm", label: "Vinirji storm" },
    ],
  },
  {
    title: "Club",
    links: [
      { href: "/teams", label: "Teams and tournaments" },
      { href: "/profile", label: "Your progress" },
    ],
  },
] as const;

export function SiteFooter() {
  const { user, profile } = useAuth();
  const signedIn = Boolean(user && profile);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-8 border-t border-ink/10 bg-surface">
      <div className="mx-auto grid w-full max-w-[1120px] gap-10 px-3 py-10 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)]">
        <div>
          <BrandMark />
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">
            Play, learn, and keep a rating. Chess for class, teams, and homework.
          </p>
          {signedIn ? (
            <Link
              href="/profile"
              className="mt-4 inline-flex text-[13px] font-medium text-ink hover:underline"
            >
              Account and stats
            </Link>
          ) : (
            <Link
              href="/login"
              className="mt-4 inline-flex h-10 items-center rounded-pill bg-brand px-4 text-[13px] font-medium text-brand-ink hover:bg-brand-hover"
            >
              Sign in
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-8">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-[13px] font-medium text-ink hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-ink/8">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-1 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[12px] font-medium text-faint">
            © {year} Vinirji Chess LLP · All rights reserved
          </p>
          <p className="text-[12px] font-medium text-faint">Private accounts. We never sell your data.</p>
        </div>
      </div>
    </footer>
  );
}
