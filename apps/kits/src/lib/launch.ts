import { countPurchasesForProduct } from "./db";
import { PRODUCTS, SITE_URL, type ProductSlug } from "./constants";

export const LAUNCH_PRODUCT: ProductSlug = "resume-builder";

const LAUNCH_BY_PRODUCT = {
  "builder-os-v1": {
    launchPriceUsd: 500,
    launchDisplayPrice: "$5",
    regularDisplayPrice: "$10",
    maxSpots: 50,
  },
  "resume-builder": {
    launchPriceUsd: 100,
    launchDisplayPrice: "$1",
    regularDisplayPrice: "$5",
    maxSpots: 50,
  },
} as const satisfies Record<
  ProductSlug,
  {
    launchPriceUsd: number;
    launchDisplayPrice: string;
    regularDisplayPrice: string;
    maxSpots: number;
  }
>;

export const LAUNCH = LAUNCH_BY_PRODUCT[LAUNCH_PRODUCT];

export type ProductPricing = {
  productSlug: ProductSlug;
  priceUsd: number;
  displayPrice: string;
  compareAtPrice: string | null;
  isLaunch: boolean;
  spotsLeft: number;
  spotsTotal: number;
  checkoutUrl: string;
  productUrl: string;
};

export function isLaunchEnabled(): boolean {
  return process.env.LAUNCH_ACTIVE !== "false";
}

export async function getProductPricing(
  productSlug: ProductSlug
): Promise<ProductPricing> {
  const product = PRODUCTS[productSlug];
  const launch = LAUNCH_BY_PRODUCT[productSlug];
  const base = {
    productSlug,
    productUrl: `${SITE_URL}/${productSlug}`,
    checkoutUrl: `${SITE_URL}/checkout?product=${productSlug}`,
  };

  const regular: ProductPricing = {
    ...base,
    priceUsd: product.priceUsd,
    displayPrice: product.displayPrice,
    compareAtPrice: null,
    isLaunch: false,
    spotsLeft: 0,
    spotsTotal: launch?.maxSpots ?? 0,
  };

  if (!isLaunchEnabled() || !launch) {
    return regular;
  }

  const sold = await countPurchasesForProduct(productSlug);
  const spotsLeft = Math.max(0, launch.maxSpots - sold);

  if (spotsLeft === 0) {
    return regular;
  }

  return {
    ...base,
    priceUsd: launch.launchPriceUsd,
    displayPrice: launch.launchDisplayPrice,
    compareAtPrice: launch.regularDisplayPrice,
    isLaunch: true,
    spotsLeft,
    spotsTotal: launch.maxSpots,
  };
}

export type ActiveLaunch = {
  productSlug: ProductSlug;
  pricing: ProductPricing;
};

/** Returns launch product + pricing when a launch is active, otherwise null. */
export async function getActiveLaunch(): Promise<ActiveLaunch | null> {
  const pricing = await getProductPricing(LAUNCH_PRODUCT);
  if (!pricing.isLaunch) return null;
  return { productSlug: LAUNCH_PRODUCT, pricing };
}
