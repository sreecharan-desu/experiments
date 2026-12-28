"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

export function CardMeta({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "live" | "brand" | "muted";
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.02em] text-secondary">
      <span
        className={cn(
          "size-1.5 rounded-full",
          tone === "live" && "bg-live",
          tone === "brand" && "bg-accent",
          tone === "muted" && "bg-primary/25",
        )}
      />
      {children}
    </span>
  );
}

export function ShowcaseCard({
  index = 0,
  href,
  meta,
  title,
  body,
  preview,
  darkPreview,
  cta = "Explore",
}: {
  index?: number;
  href?: string;
  meta?: ReactNode;
  title: string;
  body: string;
  preview: ReactNode;
  darkPreview?: boolean;
  cta?: string;
}) {
  const inner = (
    <>
      {/* Previews are desktop-only — they dominate mobile scroll */}
      <div
        className={cn(
          "relative hidden overflow-hidden p-5 md:block",
          darkPreview ? "bg-[#042C53] text-[#F1EFE8]" : "bg-background",
        )}
      >
        <div className="min-h-[148px] origin-center transition-transform duration-500 ease-out group-hover/card:scale-[1.015]">
          {preview}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4 text-left sm:gap-2 sm:p-5 md:border-t md:border-primary/[0.05]">
        {meta}
        <h3 className="font-display text-base font-medium tracking-tight text-primary sm:text-lg">
          {title}
        </h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-secondary md:line-clamp-none">
          {body}
        </p>
        {href ? (
          <span className="mt-auto hidden pt-4 text-sm text-secondary transition-colors duration-150 group-hover/card:text-primary md:inline">
            {cta}
            <span className="ml-1 inline-block transition-transform duration-150 group-hover/card:translate-x-0.5">
              →
            </span>
          </span>
        ) : null}
      </div>
    </>
  );

  const className =
    "group/card flex h-full flex-col overflow-hidden rounded-2xl border border-primary/[0.06] bg-card transition-[border-color,background-color] duration-300 hover:border-primary/18 hover:bg-primary/[0.015]";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8%" }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className="h-full"
    >
      {href ? (
        <Link href={href} className={className}>
          {inner}
        </Link>
      ) : (
        <article className={className}>{inner}</article>
      )}
    </motion.div>
  );
}
