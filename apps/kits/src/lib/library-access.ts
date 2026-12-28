import { auth } from "@/auth";
import {
  getLatestPurchaseByEmailAndProduct,
  getPurchaseByPaymentId,
} from "@/lib/db";
import type { ProductSlug } from "@/lib/constants";

export async function resolveLibraryPaymentId(
  paymentId: string | null | undefined,
  productSlug: ProductSlug = "builder-os-v1"
): Promise<string | null> {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!email) return null;

  // A payment id only grants access if it belongs to the signed-in account.
  // Otherwise a stored/leaked/shared id would unlock content for anyone.
  if (paymentId) {
    const purchase = await getPurchaseByPaymentId(paymentId);
    if (
      purchase &&
      purchase.product_slug === productSlug &&
      purchase.email.toLowerCase() === email
    ) {
      return paymentId;
    }
  }

  const purchase = await getLatestPurchaseByEmailAndProduct(email, productSlug);
  return purchase?.razorpay_payment_id ?? null;
}
