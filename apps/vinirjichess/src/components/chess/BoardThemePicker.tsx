"use client";

import type { ReactNode } from "react";
import { BOARD_THEMES, useBoardTheme } from "@/lib/boardTheme";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { cn } from "@/lib/cn";

export function BoardThemePicker({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md";
}) {
  const { theme, setTheme } = useBoardTheme();
  const dim = size === "sm" ? "h-5 w-5" : "h-6 w-6";

  return (
    <div className={cn("flex items-center gap-1.5", className)} role="group" aria-label="Board color">
      {BOARD_THEMES.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cn(
            "relative shrink-0 rounded-full border-2 p-0 transition-transform hover:scale-110",
            dim,
            theme === option.id
              ? "border-ink shadow-[0_0_0_2px_var(--color-surface),0_0_0_3.5px_var(--color-ink)]"
              : "border-ink/20",
          )}
          aria-label={option.label}
          aria-pressed={theme === option.id}
          title={option.label}
          onClick={() => setTheme(option.id)}
          style={{
            background: `linear-gradient(135deg, ${option.light} 0 50%, ${option.dark} 50% 100%)`,
          }}
        />
      ))}
    </div>
  );
}

export function BoardToolbar({
  className,
  extra,
}: {
  className?: string;
  extra?: ReactNode;
}) {
  const { theme } = useBoardTheme();
  const current = BOARD_THEMES.find((option) => option.id === theme);

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="text-eyebrow text-muted">Board</span>
        <BoardThemePicker />
        <span className="hidden truncate text-[11px] text-muted sm:inline">{current?.label}</span>
      </div>
      <div className="flex items-center gap-1.5">
        {extra}
        <SoundToggle />
      </div>
    </div>
  );
}
