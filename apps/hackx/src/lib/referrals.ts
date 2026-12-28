import { ensureSchema, sql } from "@/lib/db";
import { isCourseId, type CourseId } from "@/lib/courses";
import { logError, logInfo } from "@/lib/log";
import {
  FALLBACK_REFERRAL,
  isRewardKind,
  quotedCheckout,
  rewardAmount,
  type PublicReferral,
  type RewardKind,
} from "@/lib/offer";
import { SITE } from "@/lib/site";

const SETTINGS_ID = "default";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RESERVE_MAX_AGE_MS = 30 * 60 * 1000;

export type ReferralSettings = PublicReferral & {
  cookieDays: number;
  maxUsesPerCode: number | null;
  maxCreditInr: number | null;
  firstPurchaseOnly: boolean;
  minPaidInr: number;
  allowSelf: boolean;
};

export type ReferralCode = {
  code: string;
  email: string;
  active: boolean;
  note: string;
  createdAt: string;
};

export type ReferralConversion = {
  id: string;
  orderId: string;
  paymentId: string | null;
  refereeEmail: string;
  referrerEmail: string;
  code: string;
  courseId: CourseId;
  paidInr: number;
  refereeDiscountInr: number;
  referrerCreditInr: number;
  status: "credited" | "reversed";
  createdAt: string;
};

export type CreditEntry = {
  id: string;
  email: string;
  amountInr: number;
  kind: string;
  orderId: string | null;
  note: string;
  adminEmail: string | null;
  createdAt: string;
};

export type ReferralStats = {
  conversions: number;
  creditsIssued: number;
  creditsSpent: number;
  outstanding: number;
  reserved: number;
};

export type QuoteReferral = {
  amountInr: number;
  referral: { code: string; referrerEmail: string; discountInr: number } | null;
  creditInr: number;
  settings: ReferralSettings;
};

export type ReferralTab = "program" | "codes" | "conversions" | "wallet";

export function parseReferralTab(value?: string, codeQuery = "", conversionQuery = ""): ReferralTab {
  if (value === "codes" || value === "conversions" || value === "wallet" || value === "program") return value;
  if (conversionQuery.trim()) return "conversions";
  if (codeQuery.trim()) return "codes";
  return "program";
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function asText(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  return typeof value === "string" ? value : null;
}

function asInt(value: unknown, fallback = 0) {
  const next = typeof value === "number" ? value : Number(value);
  return Number.isFinite(next) ? Math.trunc(next) : fallback;
}

function asPositiveInt(value: unknown, min: number, max: number, label: string) {
  const next = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(next) || next < min || next > max) {
    throw new Error(`${label} must be between ${min} and ${max}.`);
  }
  return next;
}

function optionalPositiveInt(value: unknown, min: number, max: number, label: string) {
  if (value == null || value === "" || value === false) return null;
  return asPositiveInt(value, min, max, label);
}

export function looksLikeReferralCode(value: string) {
  return /^[A-Z0-9]{6,12}$/.test(value.trim().toUpperCase());
}

function generateCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

function mapSettings(row: Record<string, unknown> | undefined): ReferralSettings {
  if (!row) {
    return {
      ...FALLBACK_REFERRAL,
      cookieDays: 30,
      maxUsesPerCode: null,
      maxCreditInr: null,
      firstPurchaseOnly: false,
      minPaidInr: 1,
      allowSelf: false,
    };
  }
  const refereeKind = isRewardKind(row.referee_kind) ? row.referee_kind : "percent";
  const referrerKind = isRewardKind(row.referrer_kind) ? row.referrer_kind : "percent";
  return {
    enabled: Boolean(row.enabled),
    refereeEnabled: Boolean(row.referee_enabled),
    referrerEnabled: Boolean(row.referrer_enabled),
    creditSpendEnabled: Boolean(row.credit_spend_enabled),
    refereeKind,
    refereeValue: asInt(row.referee_value, 10),
    referrerKind,
    referrerValue: asInt(row.referrer_value, 10),
    stackWithCoupon: Boolean(row.stack_with_coupon),
    revision: asInt(row.revision, 1) || 1,
    cookieDays: asInt(row.cookie_days, 30) || 30,
    maxUsesPerCode: row.max_uses_per_code == null ? null : asInt(row.max_uses_per_code),
    maxCreditInr: row.max_credit_inr == null ? null : asInt(row.max_credit_inr),
    firstPurchaseOnly: Boolean(row.first_purchase_only),
    minPaidInr: asInt(row.min_paid_inr, 1),
    allowSelf: Boolean(row.allow_self),
  };
}

export function toPublicReferral(settings: ReferralSettings): PublicReferral {
  return {
    enabled: settings.enabled,
    refereeEnabled: settings.refereeEnabled,
    referrerEnabled: settings.referrerEnabled,
    creditSpendEnabled: settings.creditSpendEnabled,
    refereeKind: settings.refereeKind,
    refereeValue: settings.refereeValue,
    referrerKind: settings.referrerKind,
    referrerValue: settings.referrerValue,
    stackWithCoupon: settings.stackWithCoupon,
    revision: settings.revision,
  };
}

async function seedSettings() {
  await ensureSchema();
  const query = sql();
  await query`
    INSERT INTO referral_settings (id)
    VALUES (${SETTINGS_ID})
    ON CONFLICT (id) DO NOTHING
  `;
}

export async function getReferralSettings(): Promise<ReferralSettings> {
  try {
    await seedSettings();
    const query = sql();
    const rows = await query`SELECT * FROM referral_settings WHERE id = ${SETTINGS_ID} LIMIT 1`;
    return mapSettings(rows[0] as Record<string, unknown> | undefined);
  } catch (error) {
    logError("referral.settings", error);
    return mapSettings(undefined);
  }
}

export async function getPublicReferral(): Promise<PublicReferral> {
  return toPublicReferral(await getReferralSettings());
}

export async function saveReferralSettings(input: {
  enabled?: boolean;
  refereeEnabled?: boolean;
  referrerEnabled?: boolean;
  creditSpendEnabled?: boolean;
  refereeKind?: unknown;
  refereeValue?: unknown;
  referrerKind?: unknown;
  referrerValue?: unknown;
  stackWithCoupon?: boolean;
  cookieDays?: unknown;
  maxUsesPerCode?: unknown;
  maxCreditInr?: unknown;
  firstPurchaseOnly?: boolean;
  minPaidInr?: unknown;
  allowSelf?: boolean;
}) {
  await seedSettings();
  const current = await getReferralSettings();
  const refereeKind = input.refereeKind != null ? input.refereeKind : current.refereeKind;
  const referrerKind = input.referrerKind != null ? input.referrerKind : current.referrerKind;
  if (!isRewardKind(refereeKind) || !isRewardKind(referrerKind)) {
    throw new Error("Reward type must be percent or flat.");
  }
  const refereeMax = refereeKind === "percent" ? 100 : 999999;
  const referrerMax = referrerKind === "percent" ? 100 : 999999;
  const next = {
    enabled: typeof input.enabled === "boolean" ? input.enabled : current.enabled,
    refereeEnabled: typeof input.refereeEnabled === "boolean" ? input.refereeEnabled : current.refereeEnabled,
    referrerEnabled: typeof input.referrerEnabled === "boolean" ? input.referrerEnabled : current.referrerEnabled,
    creditSpendEnabled:
      typeof input.creditSpendEnabled === "boolean" ? input.creditSpendEnabled : current.creditSpendEnabled,
    refereeKind,
    refereeValue:
      input.refereeValue != null ? asPositiveInt(input.refereeValue, 1, refereeMax, "Referee reward") : current.refereeValue,
    referrerKind,
    referrerValue:
      input.referrerValue != null
        ? asPositiveInt(input.referrerValue, 1, referrerMax, "Referrer reward")
        : current.referrerValue,
    stackWithCoupon: typeof input.stackWithCoupon === "boolean" ? input.stackWithCoupon : current.stackWithCoupon,
    cookieDays: input.cookieDays != null ? asPositiveInt(input.cookieDays, 1, 365, "Cookie days") : current.cookieDays,
    maxUsesPerCode:
      input.maxUsesPerCode !== undefined
        ? optionalPositiveInt(input.maxUsesPerCode, 1, 100000, "Max uses")
        : current.maxUsesPerCode,
    maxCreditInr:
      input.maxCreditInr !== undefined
        ? optionalPositiveInt(input.maxCreditInr, 1, 999999, "Max credit")
        : current.maxCreditInr,
    firstPurchaseOnly: typeof input.firstPurchaseOnly === "boolean" ? input.firstPurchaseOnly : current.firstPurchaseOnly,
    minPaidInr: input.minPaidInr != null ? asPositiveInt(input.minPaidInr, 0, 999999, "Min paid") : current.minPaidInr,
    allowSelf: typeof input.allowSelf === "boolean" ? input.allowSelf : current.allowSelf,
  };
  const query = sql();
  await query`
    UPDATE referral_settings
    SET enabled = ${next.enabled},
        referee_enabled = ${next.refereeEnabled},
        referrer_enabled = ${next.referrerEnabled},
        credit_spend_enabled = ${next.creditSpendEnabled},
        referee_kind = ${next.refereeKind},
        referee_value = ${next.refereeValue},
        referrer_kind = ${next.referrerKind},
        referrer_value = ${next.referrerValue},
        stack_with_coupon = ${next.stackWithCoupon},
        cookie_days = ${next.cookieDays},
        max_uses_per_code = ${next.maxUsesPerCode},
        max_credit_inr = ${next.maxCreditInr},
        first_purchase_only = ${next.firstPurchaseOnly},
        min_paid_inr = ${next.minPaidInr},
        allow_self = ${next.allowSelf},
        revision = referral_settings.revision + 1,
        updated_at = now()
    WHERE id = ${SETTINGS_ID}
  `;
  return getReferralSettings();
}

function mapCode(row: Record<string, unknown>): ReferralCode | null {
  const code = typeof row.code === "string" ? row.code : "";
  const email = typeof row.email === "string" ? row.email : "";
  if (!code || !email) return null;
  return {
    code,
    email,
    active: Boolean(row.active),
    note: typeof row.note === "string" ? row.note : "",
    createdAt: asText(row.created_at) ?? "",
  };
}

export async function getReferralCode(code: string) {
  await ensureSchema();
  const normalized = code.trim().toUpperCase();
  if (!looksLikeReferralCode(normalized)) return null;
  const query = sql();
  const rows = await query`SELECT code, email, active, note, created_at FROM referral_codes WHERE code = ${normalized} LIMIT 1`;
  return rows[0] ? mapCode(rows[0] as Record<string, unknown>) : null;
}

async function insertGeneratedCode(email: string, note = "") {
  const query = sql();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateCode();
    try {
      await query`
        INSERT INTO referral_codes (code, email, note)
        VALUES (${code}, ${email}, ${note})
      `;
      return code;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!message.includes("duplicate") && !message.includes("unique")) throw error;
    }
  }
  throw new Error("Could not create a referral code.");
}

export async function ensureReferralCode(email: string) {
  const normalized = normalizeEmail(email);
  if (!normalized) throw new Error("Enter a valid email.");
  await ensureSchema();
  const query = sql();
  const existing = await query`
    SELECT code, email, active, note, created_at
    FROM referral_codes
    WHERE email = ${normalized} AND active = true
    ORDER BY created_at ASC
    LIMIT 1
  `;
  const mapped = existing[0] ? mapCode(existing[0] as Record<string, unknown>) : null;
  if (mapped) return mapped;
  const code = await insertGeneratedCode(normalized);
  return (await getReferralCode(code))!;
}

export async function createReferralCode(input: { email: string; code?: string; note?: string }) {
  const email = normalizeEmail(input.email);
  if (!email.includes("@") || email.length > 254) throw new Error("Enter a valid email.");
  await ensureSchema();
  const note = (input.note ?? "").trim().slice(0, 120);
  const requested = input.code?.trim().toUpperCase() ?? "";
  if (requested) {
    if (!looksLikeReferralCode(requested)) {
      throw new Error("Use 6–12 letters or numbers for the code.");
    }
    const query = sql();
    try {
      await query`
        INSERT INTO referral_codes (code, email, note)
        VALUES (${requested}, ${email}, ${note})
      `;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("duplicate") || message.includes("unique")) {
        throw new Error("That referral code already exists.");
      }
      throw error;
    }
    return getReferralCode(requested);
  }
  const code = await insertGeneratedCode(email, note);
  return getReferralCode(code);
}

export async function setReferralCodeActive(code: string, active: boolean) {
  const existing = await getReferralCode(code);
  if (!existing) throw new Error("Referral code not found.");
  const query = sql();
  await query`UPDATE referral_codes SET active = ${active} WHERE code = ${existing.code}`;
  return getReferralCode(existing.code);
}

export async function regenerateReferralCode(code: string) {
  const existing = await getReferralCode(code);
  if (!existing) throw new Error("Referral code not found.");
  const next = await insertGeneratedCode(existing.email, existing.note);
  const query = sql();
  await query`UPDATE referral_codes SET active = false WHERE code = ${existing.code}`;
  return getReferralCode(next);
}

export async function listReferralCodes(queryText = "") {
  await ensureSchema();
  const sqlQuery = sql();
  const needle = queryText.trim().toLowerCase();
  const pattern = needle ? `%${needle}%` : null;
  const rows = pattern
    ? await sqlQuery`
        SELECT code, email, active, note, created_at
        FROM referral_codes
        WHERE email ILIKE ${pattern} OR code ILIKE ${pattern}
        ORDER BY created_at DESC
        LIMIT 200
      `
    : await sqlQuery`
        SELECT code, email, active, note, created_at
        FROM referral_codes
        ORDER BY created_at DESC
        LIMIT 200
      `;
  return rows.map((row) => mapCode(row as Record<string, unknown>)).filter((row): row is ReferralCode => Boolean(row));
}

export async function creditBalance(email: string) {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT COALESCE(SUM(amount_inr), 0)::int AS balance
    FROM credit_ledger
    WHERE email = ${normalizeEmail(email)}
  `;
  return asInt(rows[0]?.balance);
}

async function insertLedger(input: {
  email: string;
  amountInr: number;
  kind: string;
  orderId?: string | null;
  note?: string;
  adminEmail?: string | null;
}) {
  const query = sql();
  try {
    await query`
      INSERT INTO credit_ledger (id, email, amount_inr, kind, order_id, note, admin_email)
      VALUES (
        ${crypto.randomUUID()},
        ${normalizeEmail(input.email)},
        ${input.amountInr},
        ${input.kind},
        ${input.orderId ?? null},
        ${input.note ?? ""},
        ${input.adminEmail ?? null}
      )
    `;
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("duplicate") || message.includes("unique")) return false;
    throw error;
  }
}

export async function releaseStaleReserves(email: string) {
  await ensureSchema();
  const query = sql();
  const cutoff = new Date(Date.now() - RESERVE_MAX_AGE_MS).toISOString();
  const rows = await query`
    SELECT id, amount_inr, order_id
    FROM credit_ledger
    WHERE email = ${normalizeEmail(email)}
      AND kind = 'checkout_reserve'
      AND created_at < ${cutoff}::timestamptz
      AND order_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM credit_ledger other
        WHERE other.order_id = credit_ledger.order_id
          AND other.email = credit_ledger.email
          AND other.kind IN ('checkout_spend', 'reserve_release')
      )
  `;
  for (const row of rows) {
    const orderId = typeof row.order_id === "string" ? row.order_id : "";
    const amount = asInt(row.amount_inr);
    if (!orderId || amount >= 0) continue;
    await insertLedger({
      email,
      amountInr: -amount,
      kind: "reserve_release",
      orderId,
      note: "Stale checkout reserve released",
    });
  }
}

export async function reserveCredit(email: string, orderId: string, amountInr: number) {
  if (amountInr <= 0) return;
  await releaseStaleReserves(email);
  const inserted = await insertLedger({
    email,
    amountInr: -amountInr,
    kind: "checkout_reserve",
    orderId,
  });
  if (!inserted) return;
  if ((await creditBalance(email)) < 0) {
    await insertLedger({
      email,
      amountInr,
      kind: "reserve_release",
      orderId,
      note: "Reserve rolled back",
    });
    throw new Error("Credit changed. Check the new amount, then pay again.");
  }
}

export async function convertReserveToSpend(email: string, orderId: string) {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT amount_inr FROM credit_ledger
    WHERE email = ${normalizeEmail(email)} AND order_id = ${orderId} AND kind = 'checkout_reserve'
    LIMIT 1
  `;
  const reserved = asInt(rows[0]?.amount_inr);
  if (reserved >= 0) return 0;
  const amount = -reserved;
  await insertLedger({ email, amountInr: reserved, kind: "checkout_spend", orderId });
  await insertLedger({ email, amountInr: amount, kind: "reserve_release", orderId });
  return amount;
}

async function buyerHasPurchase(email: string) {
  const query = sql();
  const rows = await query`
    SELECT 1 FROM purchases
    WHERE email = ${normalizeEmail(email)} AND (refunded_at IS NULL OR keep_access = true)
    LIMIT 1
  `;
  return rows.length > 0;
}

async function creditedUses(code: string) {
  const query = sql();
  const rows = await query`
    SELECT COUNT(*)::int AS used
    FROM referral_conversions
    WHERE code = ${code} AND status = 'credited'
  `;
  return asInt(rows[0]?.used);
}

export async function quoteReferral(input: {
  buyerEmail: string;
  afterCoupon: number;
  couponApplied: boolean;
  referralCode?: string | null;
  applyCredit: boolean;
}): Promise<QuoteReferral> {
  const settings = await getReferralSettings();
  const buyer = normalizeEmail(input.buyerEmail);
  let referral: QuoteReferral["referral"] = null;

  const requested = input.referralCode?.trim().toUpperCase() ?? "";
  const canDiscount =
    settings.enabled &&
    settings.refereeEnabled &&
    requested &&
    !(input.couponApplied && !settings.stackWithCoupon);

  if (canDiscount) {
    const row = await getReferralCode(requested);
    if (!row) throw new Error("That referral code does not exist.");
    if (!row.active) throw new Error("That referral code is turned off.");
    if (row.email === buyer && !settings.allowSelf) {
      throw new Error("You can't use your own referral code.");
    }
    if (settings.firstPurchaseOnly && (await buyerHasPurchase(buyer))) {
      throw new Error("Referral applies to a first purchase only.");
    }
    if (settings.maxUsesPerCode != null && (await creditedUses(row.code)) >= settings.maxUsesPerCode) {
      throw new Error("That referral code is used up.");
    }
    const preview = quotedCheckout({
      launch: input.afterCoupon,
      referral: { kind: settings.refereeKind, value: settings.refereeValue },
    });
    if (preview.referralDiscount > 0) {
      referral = { code: row.code, referrerEmail: row.email, discountInr: preview.referralDiscount };
    }
  }

  const afterReferral = referral
    ? quotedCheckout({
        launch: input.afterCoupon,
        referral: { kind: settings.refereeKind, value: settings.refereeValue },
      }).afterReferral
    : input.afterCoupon;

  let creditInr = 0;
  if (input.applyCredit && settings.creditSpendEnabled && buyer) {
    await releaseStaleReserves(buyer);
    const balance = Math.max(0, await creditBalance(buyer));
    creditInr = quotedCheckout({ launch: afterReferral, creditInr: balance }).creditApplied;
  }

  const amountInr = quotedCheckout({
    launch: input.afterCoupon,
    referral: referral ? { kind: settings.refereeKind, value: settings.refereeValue } : null,
    creditInr,
  }).amountInr;

  return { amountInr, referral, creditInr, settings };
}

function mapConversion(row: Record<string, unknown>): ReferralConversion | null {
  const id = typeof row.id === "string" ? row.id : "";
  const orderId = typeof row.order_id === "string" ? row.order_id : "";
  const refereeEmail = typeof row.referee_email === "string" ? row.referee_email : "";
  const referrerEmail = typeof row.referrer_email === "string" ? row.referrer_email : "";
  const code = typeof row.code === "string" ? row.code : "";
  const courseId = row.course_id;
  const status = row.status === "reversed" ? "reversed" : "credited";
  if (!id || !orderId || !refereeEmail || !referrerEmail || !code || typeof courseId !== "string" || !isCourseId(courseId)) {
    return null;
  }
  return {
    id,
    orderId,
    paymentId: typeof row.payment_id === "string" ? row.payment_id : null,
    refereeEmail,
    referrerEmail,
    code,
    courseId,
    paidInr: asInt(row.paid_inr),
    refereeDiscountInr: asInt(row.referee_discount_inr),
    referrerCreditInr: asInt(row.referrer_credit_inr),
    status,
    createdAt: asText(row.created_at) ?? "",
  };
}

export async function listReferralConversions(queryText = "") {
  await ensureSchema();
  const sqlQuery = sql();
  const needle = queryText.trim().toLowerCase();
  const pattern = needle ? `%${needle}%` : null;
  const rows = pattern
    ? await sqlQuery`
        SELECT id, order_id, payment_id, referee_email, referrer_email, code, course_id, paid_inr,
               referee_discount_inr, referrer_credit_inr, status, created_at
        FROM referral_conversions
        WHERE referee_email ILIKE ${pattern}
           OR referrer_email ILIKE ${pattern}
           OR code ILIKE ${pattern}
           OR order_id ILIKE ${pattern}
           OR COALESCE(payment_id, '') ILIKE ${pattern}
        ORDER BY created_at DESC
        LIMIT 200
      `
    : await sqlQuery`
        SELECT id, order_id, payment_id, referee_email, referrer_email, code, course_id, paid_inr,
               referee_discount_inr, referrer_credit_inr, status, created_at
        FROM referral_conversions
        ORDER BY created_at DESC
        LIMIT 200
      `;
  return rows
    .map((row) => mapConversion(row as Record<string, unknown>))
    .filter((row): row is ReferralConversion => Boolean(row));
}

async function findConversion(input: { id?: string; orderId?: string | null; paymentId?: string | null }) {
  await ensureSchema();
  const query = sql();
  if (input.id) {
    const rows = await query`
      SELECT id, order_id, payment_id, referee_email, referrer_email, code, course_id, paid_inr,
             referee_discount_inr, referrer_credit_inr, status, created_at
      FROM referral_conversions WHERE id = ${input.id} LIMIT 1
    `;
    return rows[0] ? mapConversion(rows[0] as Record<string, unknown>) : null;
  }
  if (input.orderId) {
    const rows = await query`
      SELECT id, order_id, payment_id, referee_email, referrer_email, code, course_id, paid_inr,
             referee_discount_inr, referrer_credit_inr, status, created_at
      FROM referral_conversions WHERE order_id = ${input.orderId} LIMIT 1
    `;
    if (rows[0]) return mapConversion(rows[0] as Record<string, unknown>);
  }
  if (input.paymentId) {
    const rows = await query`
      SELECT id, order_id, payment_id, referee_email, referrer_email, code, course_id, paid_inr,
             referee_discount_inr, referrer_credit_inr, status, created_at
      FROM referral_conversions WHERE payment_id = ${input.paymentId} LIMIT 1
    `;
    return rows[0] ? mapConversion(rows[0] as Record<string, unknown>) : null;
  }
  return null;
}

async function restoreSpend(email: string, orderId: string) {
  const query = sql();
  const rows = await query`
    SELECT amount_inr FROM credit_ledger
    WHERE email = ${normalizeEmail(email)} AND order_id = ${orderId} AND kind = 'checkout_spend'
    LIMIT 1
  `;
  const spent = asInt(rows[0]?.amount_inr);
  if (spent >= 0) return;
  await insertLedger({
    email,
    amountInr: -spent,
    kind: "refund_reverse",
    orderId,
    note: "Credit restored after refund",
  });
}

export async function reverseReferral(input: {
  id?: string;
  orderId?: string | null;
  paymentId?: string | null;
  note?: string;
}) {
  const conversion = await findConversion(input);
  if (conversion) {
    if (conversion.status === "credited") {
      const query = sql();
      await query`
        UPDATE referral_conversions
        SET status = 'reversed'
        WHERE id = ${conversion.id} AND status = 'credited'
      `;
      if (conversion.referrerCreditInr > 0) {
        await insertLedger({
          email: conversion.referrerEmail,
          amountInr: -conversion.referrerCreditInr,
          kind: "refund_reverse",
          orderId: conversion.orderId,
          note: input.note ?? "Referral credit reversed",
        });
      }
    }
    await restoreSpend(conversion.refereeEmail, conversion.orderId);
    return;
  }
  if (input.orderId) {
    const query = sql();
    const spends = await query`
      SELECT email FROM credit_ledger
      WHERE order_id = ${input.orderId} AND kind = 'checkout_spend'
    `;
    for (const row of spends) {
      if (typeof row.email === "string") await restoreSpend(row.email, input.orderId);
    }
  }
}

export async function reverseReferralConversion(id: string) {
  const conversion = await findConversion({ id });
  if (!conversion) throw new Error("Conversion not found.");
  if (conversion.status === "reversed") throw new Error("Already reversed.");
  await reverseReferral({ id, note: "Admin reversed conversion" });
  return findConversion({ id });
}

export async function settleReferralFromOrder(input: {
  orderId: string;
  paymentId?: string | null;
  email: string;
  courseId: CourseId;
  paidInr: number;
  referralCode?: string | null;
  referrerEmail?: string | null;
  refereeDiscountInr?: number;
}) {
  const buyer = normalizeEmail(input.email);
  await convertReserveToSpend(buyer, input.orderId);

  const settings = await getReferralSettings();
  const code = input.referralCode?.trim().toUpperCase() ?? "";
  if (!settings.enabled || !code) return;

  const row = (await getReferralCode(code)) ?? null;
  const referrer = normalizeEmail(input.referrerEmail || row?.email || "");
  if (!row?.active || !referrer) return;
  if (referrer === buyer && !settings.allowSelf) return;

  let credit = 0;
  if (settings.referrerEnabled && input.paidInr >= settings.minPaidInr) {
    credit = rewardAmount(input.paidInr, settings.referrerKind, settings.referrerValue);
    if (settings.maxCreditInr != null) {
      const room = Math.max(0, settings.maxCreditInr - (await creditBalance(referrer)));
      credit = Math.min(credit, room);
    }
  }

  const query = sql();
  try {
    await query`
      INSERT INTO referral_conversions (
        id, order_id, payment_id, referee_email, referrer_email, code, course_id,
        paid_inr, referee_discount_inr, referrer_credit_inr, status
      )
      VALUES (
        ${crypto.randomUUID()},
        ${input.orderId},
        ${input.paymentId ?? null},
        ${buyer},
        ${referrer},
        ${row.code},
        ${input.courseId},
        ${input.paidInr},
        ${Math.max(0, Math.floor(input.refereeDiscountInr ?? 0))},
        ${credit},
        'credited'
      )
    `;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("duplicate") || message.includes("unique")) return;
    throw error;
  }

  if (credit > 0) {
    await insertLedger({
      email: referrer,
      amountInr: credit,
      kind: "referral_earn",
      orderId: input.orderId,
      note: `Referral ${row.code}`,
    });
  }
  logInfo("referral.settled", { orderId: input.orderId, courseId: input.courseId, credit });
}

export async function listCreditLedger(email: string) {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT id, email, amount_inr, kind, order_id, note, admin_email, created_at
    FROM credit_ledger
    WHERE email = ${normalizeEmail(email)}
    ORDER BY created_at DESC
    LIMIT 200
  `;
  return rows.map((row) => ({
    id: typeof row.id === "string" ? row.id : "",
    email: typeof row.email === "string" ? row.email : "",
    amountInr: asInt(row.amount_inr),
    kind: typeof row.kind === "string" ? row.kind : "",
    orderId: typeof row.order_id === "string" ? row.order_id : null,
    note: typeof row.note === "string" ? row.note : "",
    adminEmail: typeof row.admin_email === "string" ? row.admin_email : null,
    createdAt: asText(row.created_at) ?? "",
  })) satisfies CreditEntry[];
}

export async function adjustCredit(input: { email: string; amountInr: unknown; note: string; adminEmail: string }) {
  const email = normalizeEmail(input.email);
  if (!email.includes("@")) throw new Error("Enter a valid email.");
  const amount = typeof input.amountInr === "number" ? input.amountInr : Number(input.amountInr);
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 999999) {
    throw new Error("Adjustment must be a non-zero whole rupee amount.");
  }
  const note = input.note.trim();
  if (note.length < 3) throw new Error("Add a short note for the ledger.");
  await insertLedger({
    email,
    amountInr: amount,
    kind: "admin_adjust",
    note,
    adminEmail: normalizeEmail(input.adminEmail),
  });
  return { email, balance: await creditBalance(email), entries: await listCreditLedger(email) };
}

export async function getReferralStats(): Promise<ReferralStats> {
  const empty = { conversions: 0, creditsIssued: 0, creditsSpent: 0, outstanding: 0, reserved: 0 };
  try {
    await ensureSchema();
    const query = sql();
    const [conversions, issued, spent, outstandingRows, reserved] = await Promise.all([
      query`SELECT COUNT(*)::int AS n FROM referral_conversions WHERE status = 'credited'`,
      query`SELECT COALESCE(SUM(amount_inr), 0)::int AS n FROM credit_ledger WHERE kind = 'referral_earn'`,
      query`SELECT COALESCE(SUM(-amount_inr), 0)::int AS n FROM credit_ledger WHERE kind = 'checkout_spend'`,
      query`SELECT COALESCE(SUM(amount_inr), 0)::int AS n FROM credit_ledger`,
      query`
        SELECT COALESCE(SUM(-amount_inr), 0)::int AS n
        FROM credit_ledger AS reserve
        WHERE kind = 'checkout_reserve'
          AND reserve.order_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM credit_ledger AS other
            WHERE other.order_id = reserve.order_id
              AND other.email = reserve.email
              AND other.kind IN ('checkout_spend', 'reserve_release')
          )
      `,
    ]);
    return {
      conversions: asInt(conversions[0]?.n),
      creditsIssued: asInt(issued[0]?.n),
      creditsSpent: asInt(spent[0]?.n),
      outstanding: asInt(outstandingRows[0]?.n),
      reserved: asInt(reserved[0]?.n),
    };
  } catch (error) {
    logError("referral.stats", error);
    return empty;
  }
}

export async function getMyReferral(email: string) {
  const settings = await getReferralSettings();
  if (!settings.enabled) {
    return { enabled: false as const };
  }
  const code = await ensureReferralCode(email);
  const [creditInr, referred] = await Promise.all([
    creditBalance(email),
    (async () => {
      const query = sql();
      const rows = await query`
        SELECT COUNT(*)::int AS n
        FROM referral_conversions
        WHERE referrer_email = ${normalizeEmail(email)} AND status = 'credited'
      `;
      return asInt(rows[0]?.n);
    })(),
  ]);
  return {
    enabled: true as const,
    code: code.code,
    shareUrl: `${SITE.url}/?ref=${code.code}`,
    creditInr: Math.max(0, creditInr),
    referredCount: referred,
  };
}

export function shareUrlForCode(code: string) {
  return `${SITE.url}/?ref=${code}`;
}
