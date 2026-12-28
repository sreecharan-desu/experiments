import { BRAND } from "@/lib/brand";
import { H_PATH, HX_VIEWBOX, X_BOTTOM_PATH, X_TOP_PATH } from "@/lib/logo-mark";

export function HxMark({
  className = "",
  hFill = "currentColor",
}: {
  className?: string;
  hFill?: string;
}) {
  return (
    <svg viewBox={HX_VIEWBOX} className={`shrink-0 ${className}`} aria-hidden>
      <path d={H_PATH} fill={hFill} />
      <path d={X_TOP_PATH} fill={BRAND.coral} />
      <path d={X_BOTTOM_PATH} fill={BRAND.purple} />
    </svg>
  );
}

/** Square mark — navy tile so it reads on Razorpay, favicons, and both themes. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-hidden>
      <rect width="32" height="32" rx="8" fill={BRAND.navy} />
      <g transform="translate(3.5 4.7) scale(0.138)">
        <path d={H_PATH} fill={BRAND.white} />
        <path d={X_TOP_PATH} fill={BRAND.coral} />
        <path d={X_BOTTOM_PATH} fill={BRAND.purple} />
      </g>
    </svg>
  );
}

function Wordmark() {
  return (
    <span className="font-display font-medium leading-none tracking-tight">
      hack<span className="hackx-x">x</span>
    </span>
  );
}

type LogoProps = {
  className?: string;
  withWtf?: boolean;
  withMark?: boolean;
  stacked?: boolean;
};

export function Logo({ className = "", withWtf = false, withMark = true, stacked = false }: LogoProps) {
  const wtf = withWtf ? (
    <span className="ml-[0.04em] text-[0.62em] font-medium tracking-tight text-primary/40">.wtf</span>
  ) : null;

  if (stacked) {
    return (
      <span className={`inline-flex flex-col items-center text-primary ${className}`}>
        <HxMark className="h-[1.9em] w-auto" />
        <span className="mt-[0.28em] inline-flex items-baseline">
          <Wordmark />
          {wtf}
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center text-primary ${className}`}>
      {withMark ? <HxMark className="mr-[0.4em] h-[1.2em] w-auto" /> : null}
      <Wordmark />
      {wtf}
    </span>
  );
}
