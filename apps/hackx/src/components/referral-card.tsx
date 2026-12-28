"use client";

import { useState } from "react";
import { formatINR } from "@/lib/format";

export function ReferralCard({
  code,
  shareUrl,
  creditInr,
  referredCount,
}: {
  code: string;
  shareUrl: string;
  creditInr: number;
  referredCount: number;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="mb-10 rounded-2xl border border-primary/[0.08] bg-card p-5 sm:p-6">
      <p className="text-xs font-medium text-secondary">Referral</p>
      <h2 className="mt-1 text-lg tracking-tight text-primary">Share hackx, earn credit</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-secondary">
        Friends use your code at checkout. You get store credit toward your next course after they pay.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="rounded-full bg-primary/[0.04] px-3 py-1.5 font-mono text-sm text-primary">{code}</code>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)] hover:bg-primary/[0.04]"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <p className="mt-3 text-sm text-secondary">
        {referredCount} paid {referredCount === 1 ? "referral" : "referrals"}
        <span className="mx-2 text-primary/20">·</span>
        {formatINR(creditInr)} credit
      </p>
    </section>
  );
}
