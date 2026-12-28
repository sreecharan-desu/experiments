"use client";

import { useEffect } from "react";
import Link from "next/link";
import { BrandBubble } from "@/components/BrandBubble";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

interface GameOverDialogProps {
  result: "white" | "black" | "draw";
  reason: string;
  whiteName?: string;
  blackName?: string;
  /** True when the person looking at this dialog is the winner. */
  celebrate?: boolean;
  /**
   * `color` → “You win!” when celebrating, else “White wins” / “Black wins” (mini-games).
   * Never uses opponent names.
   * `personal` → “You win!” when celebrating, else name or color (computer play).
   */
  resultStyle?: "personal" | "color";
  onRematch?: () => void;
  onNewGame?: () => void;
  onDismiss?: () => void;
  /** Hide the “Review board” control (mini-games don’t need post-game review). */
  showReviewBoard?: boolean;
  gameId?: string;
  saveError?: string;
}

export default function GameOverDialog({
  result,
  reason,
  whiteName,
  blackName,
  celebrate = false,
  resultStyle = "personal",
  onRematch,
  onNewGame,
  onDismiss,
  showReviewBoard = true,
  gameId,
  saveError,
}: GameOverDialogProps) {
  const colorWinner = result === "white" ? "White" : result === "black" ? "Black" : null;
  const namedWinner =
    result === "white" ? whiteName || "White" : result === "black" ? blackName || "Black" : null;
  const title =
    result === "draw"
      ? "Draw"
      : resultStyle === "color"
        ? celebrate
          ? "You win!"
          : `${colorWinner} wins`
        : celebrate
          ? "You win!"
          : namedWinner
            ? `${namedWinner} wins`
            : "";

  useEffect(() => {
    if (!onDismiss) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  return (
    <div
      className={cn(
        "abc-win-overlay fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-4",
        celebrate ? "bg-brand/25" : "bg-ink/30",
      )}
      onClick={onDismiss}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-over-title"
        className="abc-win-card w-full max-w-md max-h-[calc(100dvh-1.5rem)] space-y-4 overflow-y-auto rounded-card border border-ink/10 bg-surface p-5 text-center shadow-hard-lg sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        {celebrate ? (
          <BrandBubble className="justify-center" message="Nice one! You did it!" />
        ) : (
          <p className="text-eyebrow">{result === "draw" ? "Game over" : "Result"}</p>
        )}
        <h2 id="game-over-title" className="text-display text-2xl tracking-tight sm:text-3xl">
          {title}
        </h2>
        <p className="text-sm text-muted">{reason}</p>
        {saveError ? (
          <p className="rounded-control border border-warning/25 bg-warning-tint px-3 py-2 text-xs font-bold text-warning">
            {saveError}
          </p>
        ) : null}
        <div className="flex flex-col gap-2 pt-2">
          {gameId ? (
            <Button asChild block>
              <Link href={`/play/computer/report/${gameId}`}>View report</Link>
            </Button>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            {onRematch ? (
              <Button variant="secondary" className="flex-1" onClick={onRematch}>
                Rematch
              </Button>
            ) : null}
            {onNewGame ? (
              <Button variant="ghost" className="flex-1" onClick={onNewGame}>
                New game
              </Button>
            ) : null}
            <Button variant="outline" className="flex-1" asChild>
              <Link href="/">Home</Link>
            </Button>
          </div>
          {onDismiss && showReviewBoard ? (
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              Review board
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
