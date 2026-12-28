"use client";

import Link from "next/link";
import { ChevronRight } from "@/components/icons";
import { ownsAllCourses, useOwnedCourses } from "@/components/owned-courses";

export function HeroOfferChip({
  coupon,
}: {
  coupon: { code: string; percent: number; limit: number } | null;
}) {
  const owned = useOwnedCourses();
  const library = ownsAllCourses(owned);

  if (!coupon && library) return null;

  return (
    <Link
      href="/checkout"
      className="group/trigger inline-flex max-w-full min-w-0 items-center gap-2.5 rounded-full border border-primary/[0.08] py-1.5 pe-1.5 ps-2.5 backdrop-blur dark:bg-card/60"
    >
      {coupon ? (
        <span className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-accent shadow-[inset_0_0_0_1px_hsl(var(--accent)/0.35)]">
          NEW
        </span>
      ) : null}
      <span className="min-w-0 text-sm font-medium leading-5 text-primary">
        {coupon ? (
          <>
            <span className="sm:hidden">
              {coupon.percent}% off with {coupon.code}
            </span>
            <span className="hidden sm:inline">
              First {coupon.limit} get {coupon.percent}% off with {coupon.code}
            </span>
          </>
        ) : (
          <span>Enroll in the launch courses</span>
        )}
      </span>
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/[0.06] text-primary">
        <ChevronRight className="size-3" />
      </span>
    </Link>
  );
}
