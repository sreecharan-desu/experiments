"use client";

import Link from "next/link";

/** Simple CTA block — no character art (copyright-safe). */
export function HeroMascot({ href, greeting }: { href: string; greeting?: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-start gap-2 rounded-md border border-ink/10 bg-white p-4 hover:border-brand/40"
    >
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Vinirji Chess</span>
      <span className="text-sm font-semibold text-ink">{greeting || "Open the board"}</span>
    </Link>
  );
}
