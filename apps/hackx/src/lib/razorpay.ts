import Razorpay from "razorpay";
import crypto from "node:crypto";
import { logError, sanitizeEnv } from "./log";

const PAYMENTS_UNAVAILABLE = "Payments aren't available right now. Try again in a few minutes.";

export function readRazorpayConfig() {
  const key_id = sanitizeEnv(process.env.RAZORPAY_KEY_ID);
  const key_secret = sanitizeEnv(process.env.RAZORPAY_KEY_SECRET);

  if (!key_id || !key_secret) {
    logError("razorpay.config", new Error("Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET"));
    return { ok: false as const, error: PAYMENTS_UNAVAILABLE };
  }

  const live = key_id.startsWith("rzp_live_");
  const test = key_id.startsWith("rzp_test_");
  if (!live && !test) {
    logError("razorpay.config", new Error("RAZORPAY_KEY_ID is not a rzp_live_ / rzp_test_ key"));
    return { ok: false as const, error: PAYMENTS_UNAVAILABLE };
  }

  if (key_secret.length < 24 || key_secret.startsWith("[")) {
    logError("razorpay.config", new Error("RAZORPAY_KEY_SECRET looks truncated or placeholder"));
    return { ok: false as const, error: PAYMENTS_UNAVAILABLE };
  }

  return { ok: true as const, key_id, key_secret, mode: live ? ("live" as const) : ("test" as const) };
}

export function getRazorpay() {
  const config = readRazorpayConfig();
  if (!config.ok) {
    throw new Error(config.error);
  }
  return new Razorpay({ key_id: config.key_id, key_secret: config.key_secret });
}

export function publicKeyId() {
  return (
    sanitizeEnv(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) ||
    sanitizeEnv(process.env.RAZORPAY_KEY_ID)
  );
}

export function verifyPaymentSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  const secret = sanitizeEnv(process.env.RAZORPAY_KEY_SECRET);
  if (!secret || secret.length < 24) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(input.signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyWebhookSignature(body: string, signature: string) {
  const secret = sanitizeEnv(process.env.RAZORPAY_WEBHOOK_SECRET);
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function countPaidCouponUsesByCode() {
  const razorpay = getRazorpay();
  const used: Record<string, number> = {};
  let skip = 0;
  const page = 100;

  for (let i = 0; i < 15; i += 1) {
    const result = await razorpay.orders.all({ count: page, skip });
    const items = result.items ?? [];
    for (const order of items) {
      if (order.status !== "paid") continue;
      const notes = (order.notes ?? {}) as Record<string, string>;
      const code = notes.coupon?.trim().toUpperCase() ?? "";
      if (!code) continue;
      used[code] = (used[code] ?? 0) + 1;
    }
    if (items.length < page) break;
    skip += page;
  }

  return used;
}
