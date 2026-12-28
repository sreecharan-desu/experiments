"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { EntityCrest } from "./EntityCrest";

/**
 * Team / tournament hero — same occupancy language as Landing:
 * compact blue/white header for Vinirji module.
 */
export function EntityBanner({
  name,
  description,
  eyebrow,
  stats,
  actions,
  className,
  children,
}: {
  name: string;
  description?: string | null;
  eyebrow?: ReactNode;
  stats?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-md border border-ink/8 bg-surface shadow-hard sm:rounded-md",
        className,
      )}
    >
      <div className="relative min-h-[11rem] sm:min-h-[13rem] lg:min-h-[14.5rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-canvas via-canvas/70 to-transparent sm:from-canvas/90 sm:via-canvas/40 sm:to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-surface to-transparent"
          aria-hidden
        />

        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:p-6 lg:p-7">
          <div className="flex min-w-0 items-start gap-3.5 sm:gap-5">
            <EntityCrest
              name={name}
              description={description}
              size="xl"
              className="shadow-hard ring-4 ring-surface/80"
            />
            <div className="min-w-0 pt-0.5">
              {eyebrow ? (
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/55">
                  {eyebrow}
                </div>
              ) : null}
              <h1 className="mt-1 truncate text-[1.65rem] font-semibold leading-[1.05] tracking-tight text-ink sm:text-3xl lg:text-4xl">
                {name}
              </h1>
              {description ? (
                <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-snug text-muted sm:text-[15px] sm:leading-relaxed">
                  {description}
                </p>
              ) : null}
              {stats ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">{stats}</div>
              ) : null}
            </div>
          </div>
          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pb-1">{actions}</div>
          ) : null}
        </div>
      </div>
      {children ? (
        <div className="relative border-t border-ink/8 bg-surface px-4 py-3 sm:px-6 sm:py-3.5">
          {children}
        </div>
      ) : null}
    </section>
  );
}
