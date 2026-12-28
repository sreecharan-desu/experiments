import { v4 as uuidv4 } from "uuid";
import { createPurchase, getPurchaseByPaymentId } from "./db";
import { PRODUCTS, type ProductSlug } from "./constants";
import { getProductPricing } from "./launch";
import { isDevMode } from "./env";
import { sendPurchaseReceiptEmail } from "./mail";

export async function createDevPurchase(
  email: string,
  productSlug: ProductSlug
) {
  if (!isDevMode()) {
    throw new Error("Dev purchases are disabled");
  }

  const pricing = await getProductPricing(productSlug);
  const suffix = uuidv4().slice(0, 8);
  const paymentId = `dev_pay_${suffix}`;
  const orderId = `dev_order_${suffix}`;

  const existing = await getPurchaseByPaymentId(paymentId);
  if (!existing) {
    await createPurchase({
      email,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      amount: pricing.priceUsd,
      product_slug: productSlug,
    });
    void sendPurchaseReceiptEmail({
      email,
      paymentId,
      productName: PRODUCTS[productSlug].name,
      productSlug,
    }).catch((err) => console.error("Dev receipt email error:", err));
  }

  return paymentId;
}
