import { cache } from "react";
import { ensureSchema, sql } from "@/lib/db";
import { COURSE_LIST, COURSES, isCourseId, type CourseId } from "@/lib/courses";
import { logError } from "@/lib/log";
import { FALLBACK_REFERRAL, quotedAmount, resolveCoupon, type PublicCatalog, type PublicCoupon, type StoredCoupon } from "@/lib/offer";
import { getPublicReferral, quoteReferral } from "@/lib/referrals";
import { countPaidCouponUsesByCode } from "@/lib/razorpay";
import { COUPON } from "@/lib/site";

export type { PublicCatalog, PublicCoupon, StoredCoupon };
export { quotedAmount, resolveCoupon, pricedCourse, offerLine, checkoutPreview } from "@/lib/offer";

export class CatalogChangedError extends Error {
  catalog: PublicCatalog;
  constructor(catalog: PublicCatalog, message = "Price or coupon changed. Check the new amount, then pay again.") {
    super(message);
    this.name = "CatalogChangedError";
    this.catalog = catalog;
  }
}

let usesCache: { at: number; fresh: boolean; data: Record<string, number> } | null = null;

function fallbackPrices(): Record<CourseId, number> {
  return {
    "dsa-dev": COURSES["dsa-dev"].launchPriceInr,
    "aiml-dsa": COURSES["aiml-dsa"].launchPriceInr,
  };
}

function fallbackCatalog(): PublicCatalog {
  const prices = fallbackPrices();
  const coupon: PublicCoupon = {
    code: COUPON.code,
    percent: COUPON.percent,
    limit: COUPON.limit,
    remaining: COUPON.limit,
    featured: true,
  };
  return { revision: 1, prices, coupons: [coupon], primary: coupon, referral: FALLBACK_REFERRAL };
}

async function couponUses(fresh: boolean) {
  if (!fresh && usesCache && Date.now() - usesCache.at < 8000) return usesCache.data;
  try {
    const data = await countPaidCouponUsesByCode();
    usesCache = { at: Date.now(), fresh, data };
    return data;
  } catch (error) {
    logError("catalog.coupon-uses", error);
    return usesCache?.data ?? {};
  }
}

async function seedCatalog() {
  await ensureSchema();
  const query = sql();
  await query`INSERT INTO catalog_meta (id, revision) VALUES ('catalog', 1) ON CONFLICT (id) DO NOTHING`;
  for (const course of COURSE_LIST) {
    await query`
      INSERT INTO course_prices (course_id, launch_price_inr)
      VALUES (${course.id}, ${course.launchPriceInr})
      ON CONFLICT (course_id) DO NOTHING
    `;
  }
  await query`
    INSERT INTO coupons (code, percent, usage_limit, active, featured)
    VALUES (${COUPON.code}, ${COUPON.percent}, ${COUPON.limit}, true, true)
    ON CONFLICT (code) DO NOTHING
  `;
}

async function bumpRevision() {
  const query = sql();
  await query`
    INSERT INTO catalog_meta (id, revision)
    VALUES ('catalog', 1)
    ON CONFLICT (id) DO UPDATE SET revision = catalog_meta.revision + 1, updated_at = now()
  `;
  usesCache = null;
}

function pickPrimary(coupons: PublicCoupon[]) {
  return (
    coupons.find((coupon) => coupon.featured && coupon.remaining > 0) ??
    coupons.find((coupon) => coupon.remaining > 0) ??
    coupons.find((coupon) => coupon.featured) ??
    coupons[0] ??
    null
  );
}

async function loadCatalog(fresh: boolean): Promise<{ public: PublicCatalog; stored: StoredCoupon[] }> {
  try {
    await seedCatalog();
    const query = sql();
    const [meta, priceRows, couponRows] = await Promise.all([
      query`SELECT revision FROM catalog_meta WHERE id = 'catalog' LIMIT 1`,
      query`SELECT course_id, launch_price_inr FROM course_prices`,
      query`SELECT code, percent, usage_limit, active, featured FROM coupons ORDER BY featured DESC, created_at ASC`,
    ]);
    const uses = await couponUses(fresh);
    const prices = fallbackPrices();
    for (const row of priceRows) {
      const amount = Number(row.launch_price_inr);
      if (isCourseId(row.course_id) && Number.isFinite(amount) && amount > 0) {
        prices[row.course_id] = amount;
      }
    }
    const stored: StoredCoupon[] = couponRows
      .map((row) => {
        const code = typeof row.code === "string" ? row.code : "";
        const percent = Number(row.percent);
        const limit = Number(row.usage_limit);
        if (!code || !Number.isFinite(percent) || !Number.isFinite(limit)) return null;
        const used = uses[code] ?? 0;
        return {
          code,
          percent,
          limit,
          used,
          remaining: Math.max(0, limit - used),
          featured: Boolean(row.featured),
          active: Boolean(row.active),
        };
      })
      .filter((row): row is StoredCoupon => Boolean(row));

    const active = stored.filter((coupon) => coupon.active).map(({ used: _used, active: _active, ...coupon }) => coupon);
    const revision = typeof meta[0]?.revision === "number" ? meta[0].revision : Number(meta[0]?.revision ?? 1);
    const referral = await getPublicReferral();
    return {
      stored,
      public: {
        revision: Number.isFinite(revision) ? revision : 1,
        prices,
        coupons: active,
        primary: pickPrimary(active),
        referral,
      },
    };
  } catch (error) {
    logError("catalog.load", error);
    return { public: fallbackCatalog(), stored: [] };
  }
}

export const getCatalog = cache(async () => (await loadCatalog(false)).public);

export async function getFreshCatalog() {
  return (await loadCatalog(true)).public;
}

export async function getAdminCatalog() {
  const loaded = await loadCatalog(false);
  return { catalog: loaded.public, coupons: loaded.stored };
}

export async function listCoupons() {
  return (await loadCatalog(false)).stored;
}

export async function quoteOrder(input: {
  courseId: CourseId;
  coupon?: string | null;
  referral?: string | null;
  applyCredit?: boolean;
  buyerEmail?: string | null;
  revision?: number;
  referralRevision?: number;
  amountInr?: number;
}) {
  const catalog = await getFreshCatalog();
  const requested = input.coupon?.trim().toUpperCase() ?? "";
  if (requested && !resolveCoupon(catalog, requested)) {
    const known = catalog.coupons.find((item) => item.code === requested);
    throw new CatalogChangedError(
      catalog,
      known ? `${known.code} is closed. Launch price applies.` : "That coupon does not exist.",
    );
  }
  const coupon = resolveCoupon(catalog, requested);
  const afterCoupon = quotedAmount(catalog, input.courseId, requested);
  let quoted;
  try {
    quoted = await quoteReferral({
      buyerEmail: input.buyerEmail ?? "",
      afterCoupon,
      couponApplied: Boolean(coupon),
      referralCode: input.referral,
      applyCredit: Boolean(input.applyCredit && input.buyerEmail),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Referral could not be applied.";
    throw new CatalogChangedError(catalog, message);
  }
  if (
    (typeof input.revision === "number" && input.revision !== catalog.revision) ||
    (typeof input.referralRevision === "number" && input.referralRevision !== catalog.referral.revision) ||
    (typeof input.amountInr === "number" && input.amountInr !== quoted.amountInr)
  ) {
    throw new CatalogChangedError(catalog);
  }
  return {
    catalog,
    amountInr: quoted.amountInr,
    coupon,
    referral: quoted.referral,
    creditInr: quoted.creditInr,
  };
}

function asPositiveInt(value: unknown, min: number, max: number, label: string) {
  const next = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(next) || next < min || next > max) {
    throw new Error(`${label} must be between ${min} and ${max}.`);
  }
  return next;
}

export async function savePrices(prices: { courseId: string; launchPriceInr: unknown }[]) {
  await seedCatalog();
  const query = sql();
  for (const item of prices) {
    if (!isCourseId(item.courseId)) throw new Error("Unknown course.");
    const amount = asPositiveInt(item.launchPriceInr, 1, 999999, "Price");
    await query`
      INSERT INTO course_prices (course_id, launch_price_inr, updated_at)
      VALUES (${item.courseId}, ${amount}, now())
      ON CONFLICT (course_id) DO UPDATE SET
        launch_price_inr = excluded.launch_price_inr,
        updated_at = now()
    `;
  }
  await bumpRevision();
  return getFreshCatalog();
}

function normalizeCode(code: string) {
  const next = code.trim().toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9_-]{3,24}$/.test(next)) {
    throw new Error("Use 3–24 letters, numbers, _ or - for the code.");
  }
  return next;
}

export async function addCoupon(input: { code: string; percent: unknown; limit: unknown; featured?: boolean }) {
  await seedCatalog();
  const code = normalizeCode(input.code);
  const percent = asPositiveInt(input.percent, 1, 100, "Percent");
  const limit = asPositiveInt(input.limit, 1, 100000, "Limit");
  const query = sql();
  if (input.featured) {
    await query`UPDATE coupons SET featured = false`;
  }
  try {
    await query`
      INSERT INTO coupons (code, percent, usage_limit, active, featured)
      VALUES (${code}, ${percent}, ${limit}, true, ${Boolean(input.featured)})
    `;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("duplicate") || message.includes("unique")) {
      throw new Error("That coupon already exists.");
    }
    throw error;
  }
  await bumpRevision();
  return listCoupons();
}

export async function updateCoupon(input: {
  code: string;
  percent?: unknown;
  limit?: unknown;
  active?: boolean;
  featured?: boolean;
}) {
  await seedCatalog();
  const code = normalizeCode(input.code);
  const query = sql();
  const existing = await query`SELECT code FROM coupons WHERE code = ${code} LIMIT 1`;
  if (existing.length === 0) throw new Error("Coupon not found.");
  if (input.featured) {
    await query`UPDATE coupons SET featured = false`;
    await query`UPDATE coupons SET featured = true WHERE code = ${code}`;
  } else if (input.featured === false) {
    await query`UPDATE coupons SET featured = false WHERE code = ${code}`;
  }
  if (typeof input.active === "boolean") {
    await query`UPDATE coupons SET active = ${input.active} WHERE code = ${code}`;
  }
  if (input.percent != null) {
    const percent = asPositiveInt(input.percent, 1, 100, "Percent");
    await query`UPDATE coupons SET percent = ${percent} WHERE code = ${code}`;
  }
  if (input.limit != null) {
    const limit = asPositiveInt(input.limit, 1, 100000, "Limit");
    await query`UPDATE coupons SET usage_limit = ${limit} WHERE code = ${code}`;
  }
  await bumpRevision();
  return listCoupons();
}

export async function removeCoupon(code: string) {
  await seedCatalog();
  const query = sql();
  await query`DELETE FROM coupons WHERE code = ${normalizeCode(code)}`;
  await bumpRevision();
  return listCoupons();
}
