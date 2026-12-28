"use client";

/**
 * Large featured spectator board for the team overview.
 * Shows one live game at a time with a real board, clocks, and player info.
 * Left / right arrows cycle through all ongoing games.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Chess, type Square } from "chess.js";
import { ChevronLeft, ChevronRight, ExternalLink, Radio } from "lucide-react";
import { useGameSocket, useDisplayClock } from "@/hooks/useGameSocket";
import Board from "@/components/chess/Board";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/cn";
import type { TeamLiveGame } from "@/server/types/TeamPlayRequest";

/* ── clock formatting ───────────────────────────────────────────────── */
function fmt(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 100) / 10);
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return total < 20
    ? `${m}:${s.toFixed(1).padStart(4, "0")}`
    : `${m}:${String(Math.floor(s)).padStart(2, "0")}`;
}

/* ── single game board (connects to socket) ─────────────────────────── */
function LiveGameBoard({ game: g }: { game: TeamLiveGame }) {
  const { state } = useGameSocket(g.gameId);
  const clocks = useDisplayClock(state);

  const chess = useMemo(() => {
    const c = new Chess();
    if (state?.fen) {
      try { c.load(state.fen); } catch { /* keep start */ }
    }
    return c;
  }, [state?.fen]);

  const lastMove = useMemo(() => {
    const m = state?.moves.at(-1);
    return m ? { from: m.from as Square, to: m.to as Square } : null;
  }, [state?.moves]);

  const whiteName = g.whiteUsername;
  const blackName = g.blackUsername;
  const activeColor = state?.turn ?? "white";
  const isActive = state?.status === "active";

  function PlayerRow({
    side,
    position,
  }: {
    side: "white" | "black";
    position: "top" | "bottom";
  }) {
    const name = side === "white" ? whiteName : blackName;
    const ms = clocks[side];
    const active = isActive && activeColor === side;
    const low = ms < 30_000;
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-3 px-3 py-2",
          position === "bottom" ? "border-t border-ink/8" : "border-b border-ink/8",
          active ? "bg-brand/5" : "",
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <UserAvatar name={name} size="sm" />
          <span className={cn("truncate text-sm font-bold", active ? "text-ink" : "text-muted")}>
            {name}
          </span>
          {side === "white" ? (
            <span className="inline-block h-3 w-3 shrink-0 rounded-sm border border-ink/20 bg-white shadow-sm" aria-hidden />
          ) : (
            <span className="inline-block h-3 w-3 shrink-0 rounded-sm bg-ink/80" aria-hidden />
          )}
          {active && (
            <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-brand" aria-hidden />
          )}
        </div>
        <span
          className={cn(
            "shrink-0 rounded px-2 py-0.5 font-mono text-sm font-bold tabular-nums transition-colors",
            active
              ? low
                ? "bg-danger text-white animate-pulse"
                : "bg-ink text-canvas"
              : "bg-ink/8 text-muted",
          )}
        >
          {fmt(ms)}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Black on top */}
      <PlayerRow side="black" position="top" />

      {/* Board */}
      <div className="relative">
        <div className="aspect-square w-full">
          <Board
            game={chess}
            lastMove={lastMove}
            disabled
          />
        </div>
        {state?.status === "finished" && state.result && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/40 backdrop-blur-sm">
            <div className="rounded-xl bg-canvas px-6 py-3 text-center shadow-lg">
              <p className="text-lg font-semibold text-ink">
                {state.result.result === "draw"
                  ? "½ – ½ Draw"
                  : state.result.result === "white"
                  ? "1 – 0  White wins"
                  : "0 – 1  Black wins"}
              </p>
              <p className="mt-0.5 text-xs capitalize text-muted">{state.result.reason}</p>
            </div>
          </div>
        )}
        {!state && (
          <div className="absolute inset-0 flex items-center justify-center bg-canvas/60">
            <span className="text-sm text-muted">Connecting…</span>
          </div>
        )}
      </div>

      {/* White on bottom */}
      <PlayerRow side="white" position="bottom" />
    </div>
  );
}

/* ── exported featured board with prev/next ─────────────────────────── */
interface Props {
  games: TeamLiveGame[];
}

export function FeaturedLiveBoard({ games }: Props) {
  const [idx, setIdx] = useState(0);
  const current = games[Math.min(idx, games.length - 1)];

  if (!current) return null;

  const total = games.length;
  const hasPrev = idx > 0;
  const hasNext = idx < total - 1;

  return (
    <div className="overflow-hidden rounded-card border border-ink/10 bg-canvas shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-ink/8 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-danger">Live</span>
          </span>
          {total > 1 && (
            <span className="text-[11px] text-muted">
              Board {idx + 1} of {total}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {total > 1 && (
            <>
              <button
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                disabled={!hasPrev}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/8 hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                aria-label="Previous game"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setIdx((i) => Math.min(total - 1, i + 1))}
                disabled={!hasNext}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/8 hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                aria-label="Next game"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
          <Link
            href={`/play/live/${current.gameId}`}
            className="flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-bold text-muted transition-colors hover:bg-ink/8 hover:text-ink"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open
          </Link>
        </div>
      </div>

      {/* Board */}
      <LiveGameBoard key={current.gameId} game={current} />
    </div>
  );
}
