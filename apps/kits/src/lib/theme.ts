/**
 * Kits design tokens + Razorpay checkout theme.
 * Site palette: warm stone + near-black (no purple gradients).
 * Payment UI: Razorpay brand blue at checkout only.
 */

/** Warm stone — editorial, not vibe-coded */
export const SITE_THEME = {
  ink: "#1c1917",
  inkSoft: "#44403c",
  paper: "#fafaf9",
  surface: "#f5f5f4",
  surface2: "#eceae8",
  line: "#e7e5e4",
  lineStrong: "#d6d3d1",
  muted: "#78716c",
  muted2: "#a8a29e",
  positive: "#15803d",
  positiveBg: "#f0fdf4",
  warn: "#a16207",
  warnBg: "#fefce8",
  danger: "#be123c",
  /** Primary CTA — solid near-black */
  cta: "#171717",
  ctaHover: "#292524",
} as const;

/** Razorpay Standard Checkout theme (docs: theme.color, theme.backdrop_color) */
export const RAZORPAY_THEME = {
  /** Razorpay brand blue — buttons, icons, CTA in modal */
  color: "#3395FF",
  /** Modal overlay */
  backdropColor: "#1c191766",
} as const;

export type RazorpayCheckoutTheme = {
  color: string;
  backdrop_color: string;
};

export function getRazorpayCheckoutTheme(): RazorpayCheckoutTheme {
  return {
    color: RAZORPAY_THEME.color,
    backdrop_color: RAZORPAY_THEME.backdropColor,
  };
}

/** Razorpay fetches this server-side — must be HTTPS and PNG/JPEG (not SVG). */
export function getRazorpayLogoUrl(siteUrl: string, origin?: string): string {
  const base =
    origin?.startsWith("https://") && !origin.includes("localhost")
      ? origin
      : siteUrl;
  return `${base.replace(/\/$/, "")}/checkout-logo.png`;
}
