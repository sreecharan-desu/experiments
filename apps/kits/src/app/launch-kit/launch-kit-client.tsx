"use client";

import { useCallback, useState } from "react";
import { Check, Copy } from "lucide-react";
import { launchChecklist, launchPosts } from "@/lib/launch-posts";
import type { ProductPricing } from "@/lib/launch";
import { SHELL } from "@/lib/layout";

type LaunchKitClientProps = {
  pricing: ProductPricing;
};

export function LaunchKitClient({ pricing }: LaunchKitClientProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = useCallback(async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  return (
    <div className="min-h-screen bg-paper py-16 text-ink">
      <div className={`${SHELL} mx-auto max-w-3xl`}>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-2">
          Internal · Day 1 launch
        </p>
        <h1 className="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold tracking-[-0.03em]">
          Launch kit
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Copy-paste posts to get your first buyers today. Launch pricing:{" "}
          <strong className="text-ink">{pricing.displayPrice}</strong>
          {pricing.compareAtPrice && (
            <span className="text-muted-2 line-through">
              {" "}
              {pricing.compareAtPrice}
            </span>
          )}
          · <strong className="text-ink">{pricing.spotsLeft}</strong> spots left.
        </p>

        <section className="mt-12">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-muted-2">
            Today&apos;s checklist
          </h2>
          <ul className="mt-4 space-y-2">
            {launchChecklist.map((item, i) => (
              <li
                key={item}
                className="flex gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] text-muted"
              >
                <span className="font-mono text-[11px] font-bold text-muted-2">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 space-y-6">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-muted-2">
            Ready-to-post copy
          </h2>
          {launchPosts.map((post) => (
            <article
              key={post.id}
              className="rounded-[14px] border border-line bg-surface p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <span className="chip text-[10px]">{post.channel}</span>
                  <h3 className="mt-2 text-[14px] font-bold text-ink">
                    {post.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(post.id, post.text)}
                  className="btn-secondary btn-sm shrink-0 rounded-lg"
                >
                  {copiedId === post.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-positive" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-muted">
                {post.text}
              </pre>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
