import Razorpay from "razorpay";
import crypto from "crypto";
import {
  getCheckoutQuote,
  type CheckoutCurrency,
  DEFAULT_CHECKOUT_CURRENCY,
} from "./currency";
import { getUsdToInrRate } from "./fx";
import { type ProductSlug } from "./constants";
import { getProductPricing } from "./launch";

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials not configured");
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export async function createRazorpayOrder(
  productSlug: ProductSlug,
  currency: CheckoutCurrency = DEFAULT_CHECKOUT_CURRENCY
) {
  const pricing = await getProductPricing(productSlug);
  const inrRate = currency === "INR" ? await getUsdToInrRate() : undefined;
  const quote = getCheckoutQuote(pricing, currency, inrRate);
  const razorpay = getRazorpay();

  const order = await razorpay.orders.create({
    amount: quote.amount,
    currency: quote.currency,
    receipt: `${productSlug}-${quote.currency.toLowerCase()}-${Date.now()}`,
    notes: {
      product_slug: productSlug,
      launch: pricing.isLaunch ? "true" : "false",
    },
  });

  return order;
}

/** Server-side copy of an order, so its product and amount can't be faked by the client. */
export async function fetchRazorpayOrder(orderId: string) {
  return getRazorpay().orders.fetch(orderId);
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  return expected === signature;
}

export function getRazorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID ?? "";
}
