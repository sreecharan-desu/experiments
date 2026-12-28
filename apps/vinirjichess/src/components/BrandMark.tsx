import Link from "next/link";
import { cn } from "@/lib/cn";

/** Square brand badge — favicon, PWA, notifications. Original Vinirji mark (no third-party art). */
const LOGO = "/logo.png";
/** Transparent brand glyph for nav, watermarks, loaders. */
const MASCOT = "/mark.svg";

/** Vinirji brand mark. Badge is the green plate; watermark is the glyph. */
export function VinirjiMark({
  className,
  tone = "badge",
}: {
  className?: string;
  tone?: "badge" | "watermark";
}) {
  return (
    <img
      src={tone === "watermark" ? MASCOT : LOGO}
      alt=""
      className={cn("shrink-0 object-contain", tone === "watermark" && "select-none", className)}
      aria-hidden
    />
  );
}

const LOADER_SIZE = {
  sm: "h-5 w-auto",
  md: "h-12 w-auto",
  lg: "h-24 w-auto",
  xl: "h-32 w-auto",
} as const;

/** Pulsing brand mark used for loaders and page waits. */
export function VinirjiLoader({
  className,
  size = "md",
}: {
  className?: string;
  size?: keyof typeof LOADER_SIZE;
}) {
  return (
    <img
      src={MASCOT}
      alt=""
      className={cn("vjc-loader vjc-mark shrink-0 object-contain", LOADER_SIZE[size], className)}
      aria-hidden
    />
  );
}

export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div
      className="flex min-h-[calc(100dvh-var(--nav-h))] flex-col items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <VinirjiLoader size="xl" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function BrandMark({
  compact = false,
  href = "/",
}: {
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link href={href} className="flex min-w-0 items-center gap-2" aria-label="Vinirji Chess home">
      <img
        src={MASCOT}
        alt=""
        className={cn(
          "vjc-mark shrink-0 object-contain object-center",
          compact ? "h-7 w-auto" : "h-8 w-auto",
        )}
      />
      {compact ? null : (
        <span className="min-w-0">
          <span className="vjc-wordmark hidden truncate text-[15px] font-semibold leading-none tracking-tight text-ink min-[380px]:block">
            vinirjichess
          </span>
          <span className="mt-0.5 hidden text-[10px] font-medium tracking-wide leading-none text-muted min-[380px]:block sm:text-[11px]">
            Chess
          </span>
        </span>
      )}
    </Link>
  );
}
