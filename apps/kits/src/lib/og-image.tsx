import { SITE_THEME, RAZORPAY_THEME } from "@/lib/theme";
import { CREATOR_NAME, SITE_NAME, type ProductSlug } from "@/lib/constants";
import type { ProductPricing } from "@/lib/launch";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

/** Per-product copy so every OG image matches the product it represents. */
const PRODUCT_OG: Record<
  ProductSlug,
  { title: string; subtitle: string; chips: string[]; note: string }
> = {
  "builder-os-v1": {
    title: "Builder OS v1",
    subtitle:
      "Freelance, product, X growth & AI systems in one private library.",
    chips: ["Freelance OS", "Product OS", "X Growth OS", "AI OS"],
    note: "725+ AI prompts · private library · copy & ship",
  },
  "resume-builder": {
    title: "ResumeKit",
    subtitle:
      "ATS-friendly resume — fill in, preview live on A4, print a PDF recruiters actually read.",
    chips: ["Live A4 preview", "ATS-friendly", "Unlimited prints"],
    note: "Live A4 preview · unlimited edits & prints",
  },
};

const COLORS = {
  ink: SITE_THEME.ink,
  muted: SITE_THEME.muted,
  paper: "#ffffff",
  surface: SITE_THEME.surface,
  line: SITE_THEME.line,
  razorpay: RAZORPAY_THEME.color,
};

type OgCanvasProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  pricing?: ProductPricing;
  chips?: string[];
  pricingNote?: string;
  footer?: string;
};

export function OgCanvas({
  eyebrow,
  title,
  subtitle,
  pricing,
  chips = ["Freelance OS", "Product OS", "X Growth OS", "AI OS"],
  pricingNote = "725+ AI prompts · private library · copy & ship",
  footer,
}: OgCanvasProps) {
  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        background: COLORS.surface,
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(28,25,23,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(28,25,23,0.03) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div
        style={{
          position: "relative",
          display: "flex",
          flex: 1,
          padding: "56px 64px",
          gap: 48,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 13,
                background: COLORS.ink,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: 19,
                  height: 19,
                  borderRadius: 4,
                  background: "rgba(255,255,255,0.9)",
                }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 800,
                  color: COLORS.ink,
                  letterSpacing: "-0.03em",
                  lineHeight: 1.05,
                }}
              >
                {SITE_NAME}
              </span>
              <span style={{ fontSize: 15, color: COLORS.muted }}>
                by {CREATOR_NAME}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                padding: "6px 14px",
                borderRadius: 999,
                background: COLORS.paper,
                border: `1px solid ${COLORS.line}`,
                fontSize: 15,
                fontWeight: 600,
                color: COLORS.muted,
                marginBottom: 20,
              }}
            >
              {eyebrow}
            </div>
            <h1
              style={{
                fontSize: 64,
                fontWeight: 800,
                color: COLORS.ink,
                lineHeight: 1.05,
                margin: 0,
                letterSpacing: "-0.04em",
                maxWidth: 620,
              }}
            >
              {title}
            </h1>
            <p
              style={{
                fontSize: 24,
                color: COLORS.muted,
                marginTop: 20,
                lineHeight: 1.45,
                maxWidth: 580,
                marginBottom: 0,
              }}
            >
              {subtitle}
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 28,
              }}
            >
              {chips.map((chip) => (
                <span
                  key={chip}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 8,
                    background: COLORS.paper,
                    border: `1px solid ${COLORS.line}`,
                    fontSize: 14,
                    fontWeight: 600,
                    color: COLORS.ink,
                  }}
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          {footer ? (
            <p style={{ fontSize: 16, color: COLORS.muted, margin: 0 }}>
              {footer}
            </p>
          ) : (
            <p style={{ fontSize: 16, color: COLORS.muted, margin: 0 }}>
              kits.sreecharandesu.in
            </p>
          )}
        </div>

        {pricing && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              width: 320,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                background: COLORS.paper,
                borderRadius: 20,
                padding: "36px 32px",
                boxShadow: "0 16px 48px rgba(28, 25, 23, 0.08)",
                border: `1px solid ${COLORS.line}`,
              }}
            >
              <p
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: COLORS.muted,
                  margin: 0,
                }}
              >
                One-time · lifetime access
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 12,
                  marginTop: 16,
                }}
              >
                <span
                  style={{
                    fontSize: 72,
                    fontWeight: 800,
                    color: COLORS.ink,
                    letterSpacing: "-0.04em",
                    lineHeight: 1,
                  }}
                >
                  {pricing.displayPrice}
                </span>
                {pricing.compareAtPrice ? (
                  <span
                    style={{
                      fontSize: 28,
                      color: COLORS.muted,
                      opacity: 0.55,
                    }}
                  >
                    {pricing.compareAtPrice}
                  </span>
                ) : null}
              </div>
              {pricing.isLaunch ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    marginTop: 20,
                    padding: "12px 16px",
                    borderRadius: 10,
                    background: "#fefce8",
                    border: "1px solid #fde68a",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: 15,
                      fontWeight: 700,
                      color: "#a16207",
                    }}
                  >
                    {pricing.spotsLeft} of {pricing.spotsTotal} launch spots left
                  </p>
                </div>
              ) : null}
              <p
                style={{
                  marginTop: 20,
                  marginBottom: 0,
                  fontSize: 15,
                  color: COLORS.muted,
                  lineHeight: 1.5,
                }}
              >
                {pricingNote}
              </p>
              <p
                style={{
                  marginTop: 16,
                  marginBottom: 0,
                  fontSize: 13,
                  fontWeight: 600,
                  color: COLORS.razorpay,
                }}
              >
                Secure checkout via Razorpay
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function productOgContent(
  slug: ProductSlug,
  pricing: ProductPricing
): OgCanvasProps {
  const content = PRODUCT_OG[slug];
  return {
    eyebrow: pricing.isLaunch ? "Launch week — live now" : "Available now",
    title: content.title,
    subtitle: content.subtitle,
    chips: content.chips,
    pricingNote: content.note,
    pricing,
  };
}

export function checkoutOgContent(pricing: ProductPricing): OgCanvasProps {
  return {
    eyebrow: "Secure checkout",
    title: "Get instant access",
    subtitle: "Pay once. Unlock instantly. Lifetime access — no subscription.",
    pricingNote: "Pay once · lifetime access · instant unlock",
    pricing,
  };
}
