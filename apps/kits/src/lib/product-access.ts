import { PRODUCTS, SITE_URL, type ProductSlug } from "./constants";

/** Product detail / marketing pages (catalog links land here). */
export const PRODUCT_MARKETING_PATHS: Record<ProductSlug, string> = {
  "builder-os-v1": "/builder-os-v1",
  "resume-builder": "/resume-builder",
};

/** In-app experiences after purchase (or try-before-buy for ResumeKit). */
export const PRODUCT_APP_PATHS: Record<ProductSlug, string> = {
  "builder-os-v1": "/builder-os",
  "resume-builder": "/resume-builder",
};

export const PRODUCT_APP_PREFIXES = Object.values(PRODUCT_APP_PATHS);

export const DEFAULT_SIGN_IN_CALLBACK = "/products";

export function isResumeBuilderAppPath(
  pathname: string | null | undefined
): boolean {
  if (!pathname) return false;
  return (
    pathname === "/resume-builder" || pathname.startsWith("/resume-builder/")
  );
}

/** Product apps that render their own top chrome instead of the site header. */
export function hasStandaloneAppChrome(
  pathname: string | null | undefined
): boolean {
  return isBuilderOsAppPath(pathname) || isResumeBuilderAppPath(pathname);
}

export function isBuilderOsAppPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === "/builder-os" || pathname.startsWith("/builder-os/");
}

export function isProductAppPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return PRODUCT_APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isProductMarketingPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return Object.values(PRODUCT_MARKETING_PATHS).some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

/** ResumeKit: try the editor before purchase; other kits use a marketing page first. */
export function isTryBeforeBuyProduct(slug: ProductSlug): boolean {
  return PRODUCT_MARKETING_PATHS[slug] === PRODUCT_APP_PATHS[slug];
}

export function getProductCheckoutPath(slug: ProductSlug, auto = true): string {
  return `/checkout?product=${slug}${auto ? "&auto=1" : ""}`;
}

export function getCheckoutLoginPath(slug: ProductSlug, auto = true): string {
  return `/login?callbackUrl=${encodeURIComponent(getProductCheckoutPath(slug, auto))}`;
}

export function parseCheckoutProductFromCallback(
  callbackUrl: string
): ProductSlug | null {
  try {
    const path = callbackUrl.startsWith("/")
      ? callbackUrl
      : new URL(callbackUrl).pathname + new URL(callbackUrl).search;
    const url = new URL(path, "http://localhost");
    if (!url.pathname.startsWith("/checkout")) return null;
    const product = url.searchParams.get("product");
    if (!product || !(product in PRODUCTS)) return null;
    return product as ProductSlug;
  } catch {
    return null;
  }
}

export function isCheckoutCallback(callbackUrl: string): boolean {
  return parseCheckoutProductFromCallback(callbackUrl) !== null;
}

export function getProductMarketingPath(slug: ProductSlug): string {
  return PRODUCT_MARKETING_PATHS[slug];
}

export function getProductAppPath(slug: ProductSlug): string {
  return PRODUCT_APP_PATHS[slug];
}

export function getProductAccessUrl(productSlug: ProductSlug, paymentId: string) {
  if (productSlug === "resume-builder") {
    return `${SITE_URL}/resume-builder?payment_id=${encodeURIComponent(paymentId)}`;
  }
  return `${SITE_URL}/builder-os?payment_id=${encodeURIComponent(paymentId)}`;
}

export function getProductSuccessPath(
  productSlug: ProductSlug,
  paymentId: string,
  options?: { print?: boolean }
) {
  if (productSlug === "resume-builder") {
    const base = `/resume-builder?payment_id=${encodeURIComponent(paymentId)}`;
    return options?.print ? `${base}&print=1` : base;
  }
  return `/builder-os?payment_id=${encodeURIComponent(paymentId)}`;
}
