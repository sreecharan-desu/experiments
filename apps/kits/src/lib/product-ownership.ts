import { auth } from "@/auth";
import {
  getPurchasesByEmail,
  getLatestPurchaseByEmailAndProduct,
  type Purchase,
} from "@/lib/db";
import { PRODUCTS, type ProductSlug } from "@/lib/constants";
import { getProductSuccessPath } from "@/lib/product-access";

export type OwnedProduct = {
  productSlug: ProductSlug;
  paymentId: string;
  productName: string;
  accessUrl: string;
};

function dedupePurchasesByProduct(purchases: Purchase[]): Map<ProductSlug, Purchase> {
  const map = new Map<ProductSlug, Purchase>();
  for (const purchase of purchases) {
    const slug = purchase.product_slug as ProductSlug;
    if (!(slug in PRODUCTS) || map.has(slug)) continue;
    map.set(slug, purchase);
  }
  return map;
}

export async function getOwnedProductSlugs(email: string): Promise<ProductSlug[]> {
  const purchases = await getPurchasesByEmail(email);
  return [...dedupePurchasesByProduct(purchases).keys()];
}

export async function userOwnsProduct(
  email: string,
  slug: ProductSlug
): Promise<boolean> {
  return Boolean(await getLatestPurchaseByEmailAndProduct(email, slug));
}

export async function getOwnedProductsForEmail(
  email: string
): Promise<OwnedProduct[]> {
  const purchases = await getPurchasesByEmail(email);
  return [...dedupePurchasesByProduct(purchases).entries()].map(
    ([slug, purchase]) => ({
      productSlug: slug,
      paymentId: purchase.razorpay_payment_id,
      productName: PRODUCTS[slug].name,
      accessUrl: getProductSuccessPath(slug, purchase.razorpay_payment_id),
    })
  );
}

export async function getOwnedProductsForSession(): Promise<{
  slugs: ProductSlug[];
  purchases: OwnedProduct[];
}> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { slugs: [], purchases: [] };
  }

  const purchases = await getOwnedProductsForEmail(email);
  return {
    slugs: purchases.map((p) => p.productSlug),
    purchases,
  };
}
