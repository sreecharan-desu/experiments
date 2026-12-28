import Link from "next/link";
import { SITE_NAME, CREATOR_NAME } from "@/lib/constants";
import { BuilderOsMark } from "@/components/icons/builder-os-mark";

type LogoProps = {
  size?: "sm" | "md";
};

export function Logo({ size = "md" }: LogoProps) {
  const textSize = size === "sm" ? "text-[15px]" : "text-[17px]";
  const markSize = size === "sm" ? 28 : 32;

  return (
    <span className={`inline-flex items-center gap-2.5 ${textSize}`}>
      <BuilderOsMark
        size={markSize}
        variant="light"
        showBadge={false}
        className="shrink-0"
      />
      <span className="font-semibold tracking-[-0.02em] text-ink">
        {SITE_NAME}
      </span>
      <span className="hidden text-[12px] font-normal text-muted-2 sm:inline">
        by {CREATOR_NAME}
      </span>
    </span>
  );
}

export function LogoLink({
  size = "md",
  href = "/",
}: LogoProps & { href?: string }) {
  return (
    <Link
      href={href}
      aria-label={`${SITE_NAME} home`}
      className="group/logo -ml-1.5 shrink-0 rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-2"
    >
      <Logo size={size} />
    </Link>
  );
}
