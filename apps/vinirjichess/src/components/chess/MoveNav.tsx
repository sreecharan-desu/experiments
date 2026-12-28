"use client";

import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { unlockAudio } from "@/lib/moveSound";

export function MoveNav({
  ply,
  lastPly,
  san,
  onGoTo,
  autoplay = false,
  onToggleAutoplay,
  showAutoplay = false,
  hint,
  status,
  compact = false,
  bar = false,
  className,
}: {
  ply: number;
  lastPly: number;
  san?: string;
  onGoTo: (ply: number) => void;
  autoplay?: boolean;
  onToggleAutoplay?: () => void;
  showAutoplay?: boolean;
  hint?: string;
  status?: string | null;
  compact?: boolean;
  bar?: boolean;
  className?: string;
}) {
  const atStart = ply <= -1 || lastPly < 0;
  const atEnd = lastPly < 0 || ply >= lastPly;
  const label =
    status ||
    (lastPly < 0
      ? "No moves yet"
      : ply < 0
        ? "Start"
        : `${ply + 1} / ${lastPly + 1}${san ? ` · ${san}` : ""}`);

  const controls = (
    <div className="flex h-8 shrink-0 items-center justify-center gap-1">
      <Button
        variant="outline"
        size="icon"
        className="h-8 w-8 min-h-8 min-w-8 p-0"
        aria-label="Starting position"
        onClick={() => {
          unlockAudio();
          onGoTo(-1);
        }}
        disabled={atStart}
      >
        <ChevronFirst className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="h-8 w-8 min-h-8 min-w-8 p-0"
        aria-label="Previous move"
        onClick={() => {
          unlockAudio();
          onGoTo(ply - 1);
        }}
        disabled={atStart}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <button
        type="button"
        aria-label={autoplay ? "Pause" : "Play"}
        aria-hidden={!showAutoplay}
        tabIndex={showAutoplay ? 0 : -1}
        disabled={!showAutoplay || lastPly < 0}
        onClick={() => {
          if (!showAutoplay) return;
          unlockAudio();
          onToggleAutoplay?.();
        }}
        className={cn(
          "grid h-8 w-8 place-items-center rounded-full bg-ink text-brand transition-colors hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-40",
          !showAutoplay && "invisible",
        )}
      >
        {autoplay ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        )}
      </button>
      <Button
        variant="outline"
        size="icon"
        className="h-8 w-8 min-h-8 min-w-8 p-0"
        aria-label="Next move"
        onClick={() => {
          unlockAudio();
          onGoTo(ply + 1);
        }}
        disabled={atEnd}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="h-8 w-8 min-h-8 min-w-8 p-0"
        aria-label="Latest position"
        onClick={() => {
          unlockAudio();
          onGoTo(lastPly);
        }}
        disabled={atEnd}
      >
        <ChevronLast className="h-4 w-4" />
      </Button>
    </div>
  );

  if (bar) {
    return (
      <div className={cn("flex h-8 min-w-0 items-center gap-1", className)}>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] leading-8 tabular-nums text-muted">
          {label}
        </span>
        {controls}
      </div>
    );
  }

  return (
    <div className={cn("rounded-control border border-ink/10 bg-surface px-3 py-2", compact && "px-2 py-1.5", className)}>
      <div className={cn("flex h-4 items-center justify-between gap-2 text-[11px] text-muted", compact ? "mb-1" : "mb-1.5")}>
        <span className="min-w-0 truncate font-mono tabular-nums">{label}</span>
        {hint ? <span className="hidden truncate sm:inline">{hint}</span> : null}
      </div>
      {controls}
    </div>
  );
}
