"use client";

import { BrandMark } from "@/components/BrandMark";
import { BrandBubble } from "@/components/BrandBubble";
import { ReplayBoard } from "@/components/landing/ReplayBoard";
import { useLobbyStats } from "@/hooks/useLobbyStats";
import { OPERA_GAME } from "@/lib/famousGames";
import { cn } from "@/lib/cn";

export function AuthShell({
  children,
  mode = "login",
}: {
  children: React.ReactNode;
  mode?: "login" | "signup";
}) {
  const { players, games } = useLobbyStats();

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-2">
      <aside className="relative hidden min-h-dvh flex-col overflow-hidden border-r border-brand/40 bg-canvas-soft px-6 py-8 lg:flex xl:px-10 xl:py-10">
        <BrandMark />

        <div className="mt-6 flex shrink-0 justify-center">
          <BrandBubble
            size="sm"
            className="justify-center"
            message={
              mode === "signup"
                ? "Welcome. Create your profile."
                : "Welcome back! Ready for a game?"
            }
          />
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center py-4">
          <div className="w-full max-w-[min(100%,calc(100dvh-14.5rem))]">
            <ReplayBoard moves={OPERA_GAME} interval={780} holdEnd={2400} />
          </div>
        </div>

        <div className="shrink-0">
          <p className="text-[13px] leading-relaxed text-muted">
            {mode === "signup"
              ? "Create an account, keep a rating, and play the computer whenever you want."
              : "Pick up where you left off. Same board, same clock, same account."}
          </p>
          <p className="mt-3 text-[13px] text-muted" aria-live="polite">
            <span className="font-medium tabular-nums text-ink">{players.toLocaleString("en-IN")}</span>{" "}
            players
            <span className="mx-1.5 text-faint">·</span>
            <span className="font-medium tabular-nums text-ink">{games.toLocaleString("en-IN")}</span>{" "}
            games in play
          </p>
        </div>

        <p className="mt-4 shrink-0 font-mono text-[11px] text-faint">Vinirji Chess · private accounts</p>
      </aside>

      <div className="flex min-h-dvh flex-col bg-canvas px-4 py-8 sm:px-8 lg:px-10 lg:py-12">
        <div className="mb-6 lg:hidden">
          <BrandMark />
        </div>
        <div className="hidden h-12 shrink-0 lg:block" aria-hidden />
        <div className="mx-auto mt-0 w-full max-w-[400px] lg:mt-14">
          {children}
        </div>
      </div>
    </div>
  );
}

export function AuthCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-card border border-brand/35 bg-surface p-5 shadow-hard sm:p-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function authPrimaryBtn(block = true) {
  return cn(
    "inline-flex h-12 items-center justify-center gap-2 rounded-pill bg-brand px-5 text-[14px] font-bold text-brand-ink transition-colors hover:bg-brand-hover disabled:pointer-events-none disabled:opacity-40",
    block && "w-full",
  );
}

export function authSecondaryBtn(block = true) {
  return cn(
    "inline-flex h-12 items-center justify-center gap-2 rounded-pill border border-brand/50 bg-surface px-5 text-[14px] font-bold text-ink transition-colors hover:bg-brand-tint disabled:pointer-events-none disabled:opacity-40",
    block && "w-full",
  );
}

export function authGhostBtn() {
  return "text-[13px] font-medium text-muted transition-colors hover:text-ink";
}
