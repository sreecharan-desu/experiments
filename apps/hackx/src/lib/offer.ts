import { COURSES, discountedInr, type Course, type CourseId } from "@/lib/courses";

export type PublicCoupon = {
  code: string;
  percent: number;
  limit: number;
  remaining: number;
  featured: boolean;
};

export type StoredCoupon = PublicCoupon & {
  used: number;
  active: boolean;
};

export type RewardKind = "percent" | "flat";

export type PublicReferral = {
  enabled: boolean;
  refereeEnabled: boolean;
  referrerEnabled: boolean;
  creditSpendEnabled: boolean;
  refereeKind: RewardKind;
  refereeValue: number;
  referrerKind: RewardKind;
  referrerValue: number;
  stackWithCoupon: boolean;
  revision: number;
};

export const FALLBACK_REFERRAL: PublicReferral = {
  enabled: false,
  refereeEnabled: false,
  referrerEnabled: false,
  creditSpendEnabled: false,
  refereeKind: "percent",
  refereeValue: 10,
  referrerKind: "percent",
  referrerValue: 10,
  stackWithCoupon: false,
  revision: 1,
};

export type PublicCatalog = {
  revision: number;
  prices: Record<CourseId, number>;
  coupons: PublicCoupon[];
  primary: PublicCoupon | null;
  referral: PublicReferral;
};

export function resolveCoupon(catalog: PublicCatalog, code?: string | null) {
  const normalized = code?.trim().toUpperCase() ?? "";
  if (!normalized) return null;
  const coupon = catalog.coupons.find((item) => item.code === normalized);
  if (!coupon || coupon.remaining <= 0) return null;
  return coupon;
}

export function quotedAmount(catalog: PublicCatalog, courseId: CourseId, couponCode?: string | null) {
  const launch = catalog.prices[courseId] ?? COURSES[courseId].launchPriceInr;
  const coupon = resolveCoupon(catalog, couponCode);
  return coupon ? discountedInr(launch, coupon.percent) : launch;
}

export function isRewardKind(value: unknown): value is RewardKind {
  return value === "percent" || value === "flat";
}

export function rewardAmount(base: number, kind: RewardKind, value: number) {
  if (base <= 0 || value <= 0) return 0;
  if (kind === "percent") return Math.min(base, Math.round((base * value) / 100));
  return Math.min(base, Math.floor(value));
}

export function quotedCheckout(input: {
  launch: number;
  couponPercent?: number | null;
  referral?: { kind: RewardKind; value: number } | null;
  creditInr?: number;
}) {
  const afterCoupon = input.couponPercent ? discountedInr(input.launch, input.couponPercent) : input.launch;
  let afterReferral = afterCoupon;
  let referralDiscount = 0;
  if (input.referral) {
    referralDiscount = rewardAmount(afterCoupon, input.referral.kind, input.referral.value);
    afterReferral = Math.max(1, afterCoupon - referralDiscount);
    referralDiscount = afterCoupon - afterReferral;
  }
  const maxCredit = Math.max(0, afterReferral - 1);
  const creditApplied = Math.min(Math.max(0, Math.floor(input.creditInr ?? 0)), maxCredit);
  return {
    afterCoupon,
    afterReferral,
    referralDiscount,
    creditApplied,
    amountInr: afterReferral - creditApplied,
  };
}

export function checkoutPreview(
  catalog: PublicCatalog,
  courseId: CourseId,
  input: { couponCode?: string | null; referralCode?: string | null; creditInr?: number } = {},
) {
  const launch = catalog.prices[courseId] ?? COURSES[courseId].launchPriceInr;
  const coupon = resolveCoupon(catalog, input.couponCode);
  const ref = catalog.referral ?? FALLBACK_REFERRAL;
  const code = input.referralCode?.trim() ?? "";
  const couponWins = Boolean(coupon) && !ref.stackWithCoupon;
  const referral =
    ref.enabled && ref.refereeEnabled && code && !couponWins
      ? { kind: ref.refereeKind, value: ref.refereeValue }
      : null;
  const creditInr = ref.creditSpendEnabled ? input.creditInr ?? 0 : 0;
  return quotedCheckout({
    launch,
    couponPercent: coupon?.percent,
    referral,
    creditInr,
  });
}

export function pricedCourse(course: Course, catalog: PublicCatalog): Course {
  const launch = catalog.prices[course.id] ?? course.launchPriceInr;
  const percent = catalog.primary && catalog.primary.remaining > 0 ? catalog.primary.percent : 0;
  return {
    ...course,
    launchPriceInr: launch,
    couponPriceInr: percent ? discountedInr(launch, percent) : launch,
  };
}

export function offerLine(coupon: PublicCoupon | null) {
  if (!coupon || coupon.remaining <= 0) return "Lifetime access on the email you pay with.";
  return `First ${coupon.limit} get ${coupon.percent}% off with ${coupon.code}. Lifetime access on the email you pay with.`;
}
