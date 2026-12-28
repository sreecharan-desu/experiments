import { ensureSchema, sql } from "@/lib/db";
import { isCourseId, type CourseId } from "@/lib/courses";
import { memoTtl } from "@/lib/memo";
import { getRazorpay } from "@/lib/razorpay";
import { reverseReferral, settleReferralFromOrder } from "@/lib/referrals";
import { logError, logInfo } from "@/lib/log";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

const purchaseMemo = memoTtl<CourseId[]>(30_000);

async function paymentAllowsGrant(paymentId: string | null | undefined, orderId: string | null | undefined) {
  const razorpay = getRazorpay();
  if (paymentId) {
    const payment = await razorpay.payments.fetch(paymentId);
    if (payment.status !== "captured") return false;
    if (payment.refund_status === "full") return false;
    return true;
  }
  if (!orderId) return false;
  const order = await razorpay.orders.fetch(orderId);
  if (order.status !== "paid") return false;
  const payments = await razorpay.orders.fetchPayments(orderId);
  return payments.items.some((item) => item.status === "captured" && item.refund_status !== "full");
}

export async function grantPurchase(input: {
  email: string;
  courseId: CourseId;
  paymentId?: string | null;
  orderId?: string | null;
}) {
  const email = normalizeEmail(input.email);
  if (!email) return;
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT id, payment_id, order_id, refunded_at, keep_access
    FROM purchases
    WHERE email = ${email} AND course_id = ${input.courseId}
    LIMIT 1
  `;
  const existing = rows[0] as
    | {
        id: string;
        payment_id: string | null;
        order_id: string | null;
        refunded_at: Date | string | null;
        keep_access: boolean;
      }
    | undefined;

  if (existing && !existing.refunded_at) {
    if (input.paymentId && !existing.payment_id) {
      await query`
        UPDATE purchases
        SET payment_id = ${input.paymentId}, order_id = COALESCE(${input.orderId ?? null}, order_id)
        WHERE id = ${existing.id}
      `;
    }
    return;
  }

  if (existing?.refunded_at) {
    const samePayment = Boolean(input.paymentId && existing.payment_id && input.paymentId === existing.payment_id);
    if (samePayment || !(await paymentAllowsGrant(input.paymentId, input.orderId))) {
      logInfo("purchase.grant.skipped", { courseId: input.courseId, reason: "refunded" });
      return;
    }
    await query`
      UPDATE purchases
      SET payment_id = ${input.paymentId ?? existing.payment_id},
          order_id = ${input.orderId ?? existing.order_id},
          refunded_at = NULL,
          refund_id = NULL,
          keep_access = false
      WHERE id = ${existing.id}
    `;
    logInfo("purchase.granted", { courseId: input.courseId, orderId: input.orderId ?? null, restored: true });
    purchaseMemo.clear(email);
    return;
  }

  const id = crypto.randomUUID();
  await query`
    INSERT INTO purchases (id, email, course_id, payment_id, order_id)
    VALUES (${id}, ${email}, ${input.courseId}, ${input.paymentId ?? null}, ${input.orderId ?? null})
    ON CONFLICT (email, course_id) DO NOTHING
  `;
  logInfo("purchase.granted", { courseId: input.courseId, orderId: input.orderId ?? null });
  purchaseMemo.clear(email);
}

export async function hasPurchase(email: string, courseId: CourseId) {
  const ids = await purchasedCourseIds(email);
  return ids.includes(courseId);
}

export async function purchasedCourseIds(email: string) {
  const key = normalizeEmail(email);
  return purchaseMemo.get(key, async () => {
    await ensureSchema();
    const query = sql();
    const rows = await query`
      SELECT course_id FROM purchases
      WHERE email = ${key} AND (refunded_at IS NULL OR keep_access = true)
    `;
    return rows
      .map((row) => row.course_id)
      .filter((id): id is CourseId => typeof id === "string" && isCourseId(id));
  });
}

export type PurchaseRecord = {
  id: string;
  email: string;
  courseId: CourseId;
  paymentId: string | null;
  orderId: string | null;
  createdAt: string;
  refundedAt: string | null;
  refundId: string | null;
  keepAccess: boolean;
};

function asText(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  return typeof value === "string" ? value : null;
}

function mapPurchase(row: Record<string, unknown>): PurchaseRecord | null {
  const id = typeof row.id === "string" ? row.id : "";
  const email = typeof row.email === "string" ? row.email : "";
  const courseId = row.course_id;
  if (!id || !email || typeof courseId !== "string" || !isCourseId(courseId)) return null;
  return {
    id,
    email,
    courseId,
    paymentId: typeof row.payment_id === "string" ? row.payment_id : null,
    orderId: typeof row.order_id === "string" ? row.order_id : null,
    createdAt: asText(row.created_at) ?? "",
    refundedAt: asText(row.refunded_at),
    refundId: typeof row.refund_id === "string" ? row.refund_id : null,
    keepAccess: Boolean(row.keep_access),
  };
}

export async function listPurchases(queryText = "") {
  await ensureSchema();
  const sqlQuery = sql();
  const needle = queryText.trim().toLowerCase();
  const pattern = needle ? `%${needle}%` : null;
  const rows = pattern
    ? await sqlQuery`
        SELECT id, email, course_id, payment_id, order_id, created_at, refunded_at, refund_id, keep_access
        FROM purchases
        WHERE email ILIKE ${pattern} OR payment_id ILIKE ${pattern} OR order_id ILIKE ${pattern}
        ORDER BY created_at DESC
        LIMIT 200
      `
    : await sqlQuery`
        SELECT id, email, course_id, payment_id, order_id, created_at, refunded_at, refund_id, keep_access
        FROM purchases
        ORDER BY created_at DESC
        LIMIT 200
      `;
  return rows.map((row) => mapPurchase(row as Record<string, unknown>)).filter((row): row is PurchaseRecord => Boolean(row));
}

async function getPurchase(id: string) {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT id, email, course_id, payment_id, order_id, created_at, refunded_at, refund_id, keep_access
    FROM purchases
    WHERE id = ${id}
    LIMIT 1
  `;
  return rows[0] ? mapPurchase(rows[0] as Record<string, unknown>) : null;
}

export async function markPurchaseRefunded(input: {
  id?: string;
  paymentId?: string | null;
  orderId?: string | null;
  refundId?: string | null;
  keepAccess?: boolean;
}) {
  await ensureSchema();
  const query = sql();
  const refundId = input.refundId ?? null;
  const keepAccess = input.keepAccess;
  if (input.id) {
    if (typeof keepAccess === "boolean") {
      await query`
        UPDATE purchases
        SET refunded_at = COALESCE(refunded_at, now()),
            refund_id = COALESCE(${refundId}, refund_id),
            keep_access = ${keepAccess}
        WHERE id = ${input.id}
      `;
    } else {
      await query`
        UPDATE purchases
        SET refunded_at = COALESCE(refunded_at, now()),
            refund_id = COALESCE(${refundId}, refund_id)
        WHERE id = ${input.id}
      `;
    }
  }
  if (input.paymentId) {
    if (typeof keepAccess === "boolean") {
      await query`
        UPDATE purchases
        SET refunded_at = COALESCE(refunded_at, now()),
            refund_id = COALESCE(${refundId}, refund_id),
            keep_access = ${keepAccess}
        WHERE payment_id = ${input.paymentId}
      `;
    } else {
      await query`
        UPDATE purchases
        SET refunded_at = COALESCE(refunded_at, now()),
            refund_id = COALESCE(${refundId}, refund_id)
        WHERE payment_id = ${input.paymentId}
      `;
    }
  }
  if (input.orderId) {
    if (typeof keepAccess === "boolean") {
      await query`
        UPDATE purchases
        SET refunded_at = COALESCE(refunded_at, now()),
            refund_id = COALESCE(${refundId}, refund_id),
            keep_access = ${keepAccess}
        WHERE order_id = ${input.orderId}
      `;
    } else {
      await query`
        UPDATE purchases
        SET refunded_at = COALESCE(refunded_at, now()),
            refund_id = COALESCE(${refundId}, refund_id)
        WHERE order_id = ${input.orderId}
      `;
    }
  }
  let orderId = input.orderId ?? null;
  let paymentId = input.paymentId ?? null;
  if (input.id && (!orderId || !paymentId)) {
    const purchase = await getPurchase(input.id);
    orderId = orderId || purchase?.orderId || null;
    paymentId = paymentId || purchase?.paymentId || null;
  }
  await reverseReferral({
    orderId,
    paymentId,
    note: "Purchase refunded",
  }).catch((error) => {
    logError("referral.reverse", error, { orderId, paymentId });
  });
  purchaseMemo.clear();
}

function razorpayErrorMessage(error: unknown) {
  if (error && typeof error === "object") {
    const record = error as { error?: { description?: string }; message?: string };
    return record.error?.description || record.message || "Refund failed.";
  }
  return error instanceof Error ? error.message : "Refund failed.";
}

function alreadyRefunded(message: string) {
  const lower = message.toLowerCase();
  return lower.includes("already") && lower.includes("refund");
}

async function resolvePaymentId(purchase: PurchaseRecord) {
  if (purchase.paymentId) return purchase.paymentId;
  if (!purchase.orderId) return null;
  const razorpay = getRazorpay();
  const payments = await razorpay.orders.fetchPayments(purchase.orderId);
  const match =
    payments.items.find((item) => item.status === "captured" || item.status === "refunded") ??
    payments.items[0];
  const paymentId = match?.id ?? null;
  if (paymentId) {
    const query = sql();
    await query`UPDATE purchases SET payment_id = ${paymentId} WHERE id = ${purchase.id}`;
  }
  return paymentId;
}

export async function refundPurchase(
  purchaseId: string,
  byEmail: string,
  options: { revokeAccess?: boolean } = {},
) {
  const purchase = await getPurchase(purchaseId);
  if (!purchase) throw new Error("Purchase not found.");
  if (purchase.refundedAt) throw new Error("Already refunded.");
  const keepAccess = options.revokeAccess === false;

  const paymentId = await resolvePaymentId(purchase);
  if (!paymentId) {
    await markPurchaseRefunded({ id: purchase.id, keepAccess });
    return { refundId: null as string | null, localOnly: true, keepAccess };
  }

  const razorpay = getRazorpay();
  const payment = await razorpay.payments.fetch(paymentId);
  if (payment.status === "refunded" || payment.refund_status === "full") {
    const existing = await razorpay.payments.fetchMultipleRefund(paymentId);
    const refundId = existing.items[0]?.id ?? null;
    await markPurchaseRefunded({ id: purchase.id, paymentId, refundId, keepAccess });
    return { refundId, localOnly: false, keepAccess };
  }

  try {
    const refund = await razorpay.payments.refund(paymentId, {
      speed: "normal",
      notes: { by: byEmail, reason: "admin refund", keepAccess: keepAccess ? "1" : "0" },
    });
    await markPurchaseRefunded({ id: purchase.id, paymentId, refundId: refund.id, keepAccess });
    logInfo("purchase.refunded", { courseId: purchase.courseId, refundId: refund.id, keepAccess });
    return { refundId: refund.id, localOnly: false, keepAccess };
  } catch (error) {
    const message = razorpayErrorMessage(error);
    if (alreadyRefunded(message)) {
      await markPurchaseRefunded({ id: purchase.id, paymentId, keepAccess });
      return { refundId: null as string | null, localOnly: false, keepAccess };
    }
    logError("purchase.refund", error, { purchaseId });
    throw new Error(message);
  }
}

export async function setPurchaseAccess(purchaseId: string, keepAccess: boolean) {
  const purchase = await getPurchase(purchaseId);
  if (!purchase) throw new Error("Purchase not found.");
  if (!purchase.refundedAt) throw new Error("Refund this purchase before changing leftover access.");
  await ensureSchema();
  const query = sql();
  await query`UPDATE purchases SET keep_access = ${keepAccess} WHERE id = ${purchaseId}`;
  purchaseMemo.clear(normalizeEmail(purchase.email));
  logInfo("purchase.access", { courseId: purchase.courseId, keepAccess });
  return { keepAccess };
}

export async function grantPurchaseFromOrder(orderId: string, paymentId?: string | null) {
  try {
    const razorpay = getRazorpay();
    const order = await razorpay.orders.fetch(orderId);
    const notes = (order.notes ?? {}) as Record<string, string>;
    const email = notes.email?.trim() ?? "";
    const courseId = notes.courseId;
    if (!email || !isCourseId(courseId)) {
      logError("purchase.order", new Error("Order notes missing email or courseId"), { orderId });
      return;
    }
    if (!(await paymentAllowsGrant(paymentId, orderId))) {
      logInfo("purchase.grant.skipped", { courseId, orderId, reason: "not-captured" });
      return;
    }
    await grantPurchase({ email, courseId, paymentId, orderId });
    const paidInr = Math.round(Number(order.amount) / 100);
    try {
      await settleReferralFromOrder({
        orderId,
        paymentId,
        email,
        courseId,
        paidInr: Number.isFinite(paidInr) ? paidInr : 0,
        referralCode: notes.referral || notes.referralCode || "",
        referrerEmail: notes.referrerEmail || "",
        refereeDiscountInr: Number(notes.refereeDiscountInr || 0),
      });
    } catch (error) {
      logError("referral.settle", error, { orderId });
    }
  } catch (error) {
    logError("purchase.order", error, { orderId });
    throw error;
  }
}
