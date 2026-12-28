import { KitsMarkGraphic } from "./kits-mark-graphic";

type BuilderOsMarkProps = {
  className?: string;
  size?: number;
  variant?: "light" | "dark";
  showBadge?: boolean;
};

/** Distinctive Builder OS mark — four stacked systems + star accent. */
export function BuilderOsMark({
  className = "",
  size = 64,
  variant = "dark",
  showBadge,
}: BuilderOsMarkProps) {
  const isLight = variant === "light";
  const badge = showBadge ?? size >= 52;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <div
        className={
          isLight
            ? "absolute inset-0 rounded-[22%] bg-ink opacity-[0.04]"
            : "absolute inset-0 rounded-[22%] bg-white opacity-[0.06]"
        }
        style={{ transform: "rotate(-8deg) scale(1.08)" }}
      />
      <div
        className={
          isLight
            ? "absolute inset-[6%] rounded-[20%] border border-line-strong bg-paper shadow-[var(--shadow-soft)]"
            : "absolute inset-[6%] rounded-[20%] border border-white/20 bg-gradient-to-br from-white/20 via-white/10 to-white/5 shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
        }
      />
      <div className="relative z-10 h-[58%] w-[58%]">
        <KitsMarkGraphic variant={variant} />
      </div>
      {badge && (
        <span className="absolute -bottom-0.5 -right-0.5 flex size-[30%] min-h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-paper bg-ink text-[7px] font-bold uppercase tracking-[0.08em] text-paper">
          v1
        </span>
      )}
    </div>
  );
}
