"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SignInButtons } from "@/components/sign-in-buttons";
import type { AuthUser } from "@/components/auth-menu";
import { CourseLangBadges } from "@/components/course-lang-badges";
import { CourseThumb } from "@/components/course-thumb";
import { CourseSyllabus } from "@/components/course-syllabus";
import { Price } from "@/components/price";
import { COURSE_LIST, COURSES, type CourseId } from "@/lib/courses";
import {
  checkoutPreview,
  resolveCoupon,
  type PublicCatalog,
} from "@/lib/offer";
import { formatINR } from "@/lib/format";
import type { SyllabusTrack } from "@/lib/syllabus";

export function CheckoutClient({
  initialCourseId,
  initialCatalog,
  initialReferral = "",
  initialCreditInr = 0,
  user = null,
  syllabi,
  ownedCourseIds = [],
}: {
  initialCourseId: CourseId;
  initialCatalog: PublicCatalog;
  initialReferral?: string;
  initialCreditInr?: number;
  user?: AuthUser | null;
  syllabi: SyllabusTrack[];
  ownedCourseIds?: CourseId[];
}) {
  const signedIn = Boolean(user?.email);
  const [courseId, setCourseId] = useState<CourseId>(initialCourseId);
  const [catalog, setCatalog] = useState(initialCatalog);
  const [couponInput, setCouponInput] = useState(initialCatalog.primary?.code ?? "");
  const [couponOn, setCouponOn] = useState(Boolean(initialCatalog.primary?.remaining));
  const [referralInput, setReferralInput] = useState(initialReferral);
  const [creditInr, setCreditInr] = useState(initialCreditInr);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const checkoutRef = useRef<RazorpayInstance | null>(null);
  const openRef = useRef(false);
  const amountRef = useRef(0);
  const payRef = useRef<HTMLDivElement>(null);

  const applied = couponOn ? resolveCoupon(catalog, couponInput) : null;
  const preview = checkoutPreview(catalog, courseId, {
    couponCode: applied?.code,
    referralCode: referralInput,
    creditInr,
  });
  const amount = preview.amountInr;
  const course = COURSES[courseId];
  const launch = catalog.prices[courseId] ?? course.launchPriceInr;
  const owned = ownedCourseIds.includes(courseId);
  const ownsAll = COURSE_LIST.every((item) => ownedCourseIds.includes(item.id));
  amountRef.current = amount;

  const abortCheckout = useCallback((message: string, next?: PublicCatalog) => {
    checkoutRef.current?.close();
    checkoutRef.current = null;
    openRef.current = false;
    setBusy(false);
    if (next) setCatalog(next);
    setError(message);
  }, []);

  const applyCatalog = useCallback(
    (next: PublicCatalog) => {
      const nextApplied = couponOn ? resolveCoupon(next, couponInput) : null;
      const nextAmount = checkoutPreview(next, courseId, {
        couponCode: nextApplied?.code,
        referralCode: referralInput,
        creditInr,
      }).amountInr;
      if (
        openRef.current &&
        (next.revision !== catalog.revision ||
          next.referral?.revision !== catalog.referral?.revision ||
          nextAmount !== amountRef.current)
      ) {
        abortCheckout("Price or coupon changed. Check the new amount, then pay again.", next);
        return;
      }
      setCatalog(next);
    },
    [abortCheckout, catalog.referral?.revision, catalog.revision, couponInput, couponOn, courseId, creditInr, referralInput],
  );

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/catalog");
        const data = (await response.json()) as PublicCatalog;
        if (!cancelled && typeof data.revision === "number") applyCatalog(data);
      } catch {
        return;
      }
    }
    const id = window.setInterval(() => void refresh(), 15000);
    const onVis = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [applyCatalog]);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetch("/api/referral", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ creditInr?: number }>)
      .then((data) => {
        if (!cancelled && typeof data.creditInr === "number") setCreditInr(Math.max(0, data.creditInr));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("course", courseId);
    const ref = referralInput.trim().toUpperCase();
    if (ref) url.searchParams.set("ref", ref);
    else url.searchParams.delete("ref");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, [courseId, referralInput]);

  const status = useMemo(() => {
    if (applied) return `${applied.remaining} of ${applied.limit} left with ${applied.code}`;
    const typed = couponInput.trim().toUpperCase();
    const known = catalog.coupons.find((item) => item.code === typed);
    if (known && known.remaining <= 0) return `${known.code} is closed. Launch price applies.`;
    const primary = catalog.primary;
    if (primary && primary.remaining > 0) {
      return `First ${primary.limit} get ${primary.percent}% off with ${primary.code}`;
    }
    return "Launch price";
  }, [applied, catalog.coupons, catalog.primary, couponInput]);

  function isCompactCheckout() {
    return window.matchMedia("(max-width: 1023px)").matches;
  }

  function scrollToPay() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    payRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function selectCourse(id: CourseId) {
    setCourseId(id);
    if (!isCompactCheckout()) return;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollToPay());
    });
  }

  async function pay() {
    setError("");
    if (!user?.email) {
      setError("Sign in before you pay.");
      return;
    }
    setBusy(true);
    try {
      await loadRazorpay();
      if (typeof window.Razorpay !== "function") {
        throw new Error("Razorpay checkout could not load.");
      }
      const liveRes = await fetch("/api/catalog");
      const live = (await liveRes.json()) as PublicCatalog;
      const liveApplied = couponOn ? resolveCoupon(live, couponInput) : null;
      const liveAmount = checkoutPreview(live, courseId, {
        couponCode: liveApplied?.code,
        referralCode: referralInput,
        creditInr,
      }).amountInr;
      if (
        live.revision !== catalog.revision ||
        live.referral?.revision !== catalog.referral?.revision ||
        liveAmount !== amount
      ) {
        abortCheckout("Price or coupon changed. Check the new amount, then pay again.", live);
        return;
      }
      setCatalog(live);

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          coupon: liveApplied?.code,
          referral: referralInput.trim().toUpperCase() || undefined,
          applyCredit: creditInr > 0,
          revision: live.revision,
          referralRevision: live.referral?.revision,
          amountInr: liveAmount,
        }),
      });
      const order = (await orderRes.json()) as {
        error?: string;
        alreadyOwned?: boolean;
        priceChanged?: boolean;
        catalog?: PublicCatalog;
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
      };
      if (order.alreadyOwned) {
        window.location.href = `/learn/${courseId}`;
        return;
      }
      if (order.priceChanged && order.catalog) {
        abortCheckout(order.error || "Price or coupon changed. Check the new amount, then pay again.", order.catalog);
        return;
      }
      if (!orderRes.ok || !order.orderId || !order.keyId) {
        throw new Error(order.error || "Could not create order.");
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: Number(order.amount),
        currency: order.currency ?? "INR",
        name: "hackx",
        image: `${window.location.origin}/logo.svg`,
        description: course.name,
        order_id: order.orderId,
        prefill: { email: user.email, name: user.name ?? undefined },
        notes: { courseId, coupon: liveApplied?.code ?? "" },
        theme: { color: "#000000" },
        handler: async (response) => {
          openRef.current = false;
          checkoutRef.current = null;
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const verify = (await verifyRes.json()) as { ok?: boolean; error?: string };
          if (!verifyRes.ok || !verify.ok) {
            setError(verify.error || "Payment could not be verified.");
            setBusy(false);
            return;
          }
          window.location.href = `/success?course=${courseId}&payment=${response.razorpay_payment_id}`;
        },
        modal: {
          ondismiss: () => {
            openRef.current = false;
            checkoutRef.current = null;
            setBusy(false);
          },
        },
      });
      checkoutRef.current = checkout;
      openRef.current = true;
      checkout.open();
    } catch (err) {
      openRef.current = false;
      checkoutRef.current = null;
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setBusy(false);
    }
  }

  return (
    <>
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <p className="text-sm font-medium text-secondary">{ownsAll ? "Library" : "Enroll"}</p>
          <h1 className="font-display mt-2 text-4xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
            {ownsAll ? "You’re in." : "Get your seat."}
          </h1>
          <p className="mt-4 text-pretty text-base leading-relaxed text-secondary sm:text-lg">
            {ownsAll
              ? "This account already has the launch courses. Open a recording from the library."
              : catalog.primary && catalog.primary.remaining > 0
                ? `First ${catalog.primary.limit} get ${catalog.primary.percent}% off with ${catalog.primary.code}. Sign in, then pay. Access goes to that email.`
                : "Sign in, then pay. Access goes to that email."}
          </p>
        </div>
        <p className="text-sm text-secondary lg:pb-1" aria-live="polite">
          {status}
        </p>
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        {COURSE_LIST.map((item) => {
          const selected = item.id === courseId;
          const tileAmount = checkoutPreview(catalog, item.id, {
            couponCode: applied?.code,
            referralCode: referralInput,
            creditInr,
          }).amountInr;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectCourse(item.id)}
              aria-pressed={selected}
              className={`overflow-hidden rounded-2xl border text-left transition-colors duration-150 ${
                selected
                  ? "border-accent/50 bg-card"
                  : "border-primary/[0.08] bg-card hover:border-primary/20"
              }`}
            >
              <div className="relative aspect-[16/7] overflow-hidden">
                <CourseThumb courseId={item.id} />
              </div>
              <div className="flex items-start gap-3 p-5 sm:p-6">
                <span
                  className={`mt-1 size-3.5 shrink-0 rounded-full border ${
                    selected ? "border-accent bg-accent" : "border-primary/25"
                  }`}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-display text-xl tracking-tight text-primary">{item.name}</p>
                    <p className="shrink-0 font-display text-lg tracking-tight text-primary">
                      {ownedCourseIds.includes(item.id) ? "Yours" : formatINR(tileAmount)}
                    </p>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-secondary">{item.tagline}</p>
                  <CourseLangBadges languages={item.languages} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {owned ? null : (
      <button
        type="button"
        onClick={() => scrollToPay()}
        className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04] lg:hidden"
      >
        Continue to price and pay
      </button>
      )}

      <div className="mt-4 grid gap-10 rounded-2xl border border-primary/[0.08] bg-card p-5 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
        <div>
          <p className="text-sm font-medium text-secondary">{course.tracks.join(" · ")}</p>
          <CourseLangBadges languages={course.languages} />
          <ul className="mt-5 space-y-3">
            {course.includes.map((item) => (
              <li key={item} className="flex gap-3 text-sm leading-relaxed text-secondary sm:text-base">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                {item}
              </li>
            ))}
          </ul>
          <Link
            href={`#syllabus`}
            className="mt-6 inline-block text-sm font-medium text-secondary underline decoration-primary/20 underline-offset-4 hover:text-primary hover:decoration-primary"
          >
            See the syllabus
          </Link>
          {signedIn && user?.email ? (
            <div className="mt-8 flex items-center gap-3">
              {user.image ? (
                <img
                  src={user.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-10 rounded-full object-cover"
                />
              ) : (
                <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-medium text-background">
                  {(user.name || user.email).slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-primary">{user.name || user.email.split("@")[0]}</p>
                <p className="truncate text-xs text-secondary">Access goes to {user.email}</p>
              </div>
            </div>
          ) : null}
        </div>

        <div
          id="pay"
          ref={payRef}
          tabIndex={-1}
          className="scroll-mt-24 outline-none lg:order-none lg:border-l lg:border-primary/[0.06] lg:pl-16 max-lg:order-first"
        >
          {owned ? (
            <>
              <p className="text-sm font-medium text-secondary">Yours · lifetime access</p>
              <p className="mt-3 text-pretty text-base leading-relaxed text-secondary">
                This email already has {course.name}. No payment on this course.
              </p>
              <Link
                href={`/learn/${courseId}`}
                className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-accent text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-hover"
              >
                Open course
              </Link>
            </>
          ) : (
            <>
          <Price launch={launch} amount={amount} percent={applied?.percent} />
          {preview.referralDiscount > 0 || preview.creditApplied > 0 ? (
            <p className="mt-2 text-sm text-secondary">
              {preview.referralDiscount > 0 ? `Referral −${formatINR(preview.referralDiscount)}` : null}
              {preview.referralDiscount > 0 && preview.creditApplied > 0 ? " · " : null}
              {preview.creditApplied > 0 ? `Credit −${formatINR(preview.creditApplied)}` : null}
            </p>
          ) : null}
          {signedIn ? (
            <>
            <label className="mt-6 block text-sm font-medium text-primary">
              <span className="flex items-center justify-between gap-2">
                Coupon
                {applied ? <span className="text-[11px] font-medium text-accent">{applied.code} applied</span> : null}
              </span>
              <input
                value={couponInput}
                onChange={(e) => {
                  setCouponInput(e.target.value);
                  setCouponOn(true);
                }}
                placeholder={catalog.primary?.code ?? "CODE"}
                className={`mt-2 h-11 w-full rounded-lg border bg-background px-3 font-mono text-primary outline-none placeholder:text-secondary focus-visible:ring-1 ${
                  applied
                    ? "border-accent/40 focus-visible:ring-accent/40"
                    : "border-primary/15 focus-visible:ring-primary/40"
                }`}
              />
            </label>
            {catalog.referral?.enabled ? (
              <label className="mt-4 block text-sm font-medium text-primary">
                <span className="flex items-center justify-between gap-2">
                  Referral
                  {preview.referralDiscount > 0 ? (
                    <span className="text-[11px] font-medium text-accent">applied</span>
                  ) : null}
                </span>
                <input
                  value={referralInput}
                  onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="mt-2 h-11 w-full rounded-lg border border-primary/15 bg-background px-3 font-mono text-primary outline-none placeholder:text-secondary focus-visible:ring-1 focus-visible:ring-primary/40"
                />
                {applied && !catalog.referral.stackWithCoupon ? (
                  <span className="mt-1.5 block text-[11px] font-normal text-secondary">
                    Referral doesn’t stack with coupons. Coupon wins.
                  </span>
                ) : null}
              </label>
            ) : null}
            </>
          ) : (
            <div className="mt-6">
              <SignInButtons redirectTo={`/checkout?course=${courseId}`} />
            </div>
          )}
          {error ? (
            <p role="alert" aria-live="polite" className="mt-4 text-sm text-error">
              {error}
            </p>
          ) : null}
          {signedIn ? (
            <button
              type="button"
              onClick={() => void pay()}
              disabled={busy}
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-accent text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
            >
              {busy ? "Opening Razorpay…" : `Pay ${formatINR(amount)}`}
            </button>
          ) : (
            <p className="mt-4 text-sm leading-5 text-secondary">Sign in first. Then Razorpay.</p>
          )}
          <p className="mt-4 text-xs leading-5 text-secondary">
            Payments by Razorpay. By paying you agree to the{" "}
            <Link href="/terms" className="underline decoration-primary/20 hover:decoration-primary">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/refund" className="underline decoration-primary/20 hover:decoration-primary">
              refund policy
            </Link>
            .
          </p>
            </>
          )}
        </div>
      </div>
    </div>
      <CourseSyllabus
        tracks={course.tracks}
        syllabi={syllabi.filter((item) => course.tracks.includes(item.track))}
        payHref={owned ? "/learn" : "#pay"}
      />
      <div className="h-20 lg:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/[0.08] bg-background/90 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-primary">{course.name}</p>
            <p className="text-[13px] text-secondary">{owned ? "Yours" : formatINR(amount)}</p>
          </div>
          {owned ? (
            <Link
              href={`/learn/${courseId}`}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-white"
            >
              Open course
            </Link>
          ) : signedIn ? (
            <button
              type="button"
              onClick={() => void pay()}
              disabled={busy}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-white disabled:opacity-60"
            >
              {busy ? "Opening…" : `Pay ${formatINR(amount)}`}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => scrollToPay()}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-white"
            >
              Continue to pay
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (typeof window.Razorpay === "function") {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load Razorpay.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay."));
    document.body.appendChild(script);
  });
}
