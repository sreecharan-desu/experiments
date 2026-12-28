"use client";

/**
 * A compact spectator-mode board card for the tournament page.
 * Connects to the live game server and streams the current position.
 * Clicking the card opens the full live board page.
 */
import Link from "next/link";
import { Maximize2 } from "lucide-react";
import { useGameSocket, useDisplayClock } from "@/hooks/useGameSocket";
import { BoardThumbnail } from "@/components/chess/BoardThumbnail";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/cn";

interface Props {
  gameId: string;
  boardNumber: number;
  whiteName: string;
  blackName: string;
  whitePhotoURL?: string;
  blackPhotoURL?: string;
  /** Flip the board so black is at bottom (e.g. current user plays black). */
  flipped?: boolean;
}

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 100) / 10);
  const minutes = Math.floor(total / 60);
  const seconds = total - minutes * 60;
  return total < 20
    ? `${minutes}:${seconds.toFixed(1).padStart(4, "0")}`
    : `${minutes}:${String(Math.floor(seconds)).padStart(2, "0")}`;
}

function ClockBadge({ ms, active }: { ms: number; active: boolean }) {
  const low = ms < 30_000;
  return (
    <span
      className={cn(
        "rounded px-1.5 py-0.5 font-mono text-xs tabular-nums font-semibold transition-colors",
        active
          ? low
            ? "bg-danger text-white animate-pulse"
            : "bg-ink text-canvas"
          : "bg-ink/10 text-muted",
      )}
    >
      {formatClock(ms)}
    </span>
  );
}

function PlayerRow({
  name,
  photoURL,
  ms,
  active,
}: {
  name: string;
  photoURL?: string;
  ms: number;
  active: boolean;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-2 px-3 py-1.5",
      active ? "bg-brand/5" : "")}>
      <div className="flex items-center gap-2 min-w-0">
        <UserAvatar name={name} photoURL={photoURL} size="xs" />
        <span className={cn("truncate text-xs font-semibold", active ? "text-ink" : "text-muted")}>
          {name}
        </span>
        {active && (
          <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse shrink-0" />
        )}
      </div>
      <ClockBadge ms={ms} active={active} />
    </div>
  );
}

export function LiveBoardCard({
  gameId,
  boardNumber,
  whiteName,
  blackName,
  whitePhotoURL,
  blackPhotoURL,
  flipped = false,
}: Props) {
  const { state } = useGameSocket(gameId);
  const clocks = useDisplayClock(state);

  const topColor = flipped ? "white" : "black";
  const bottomColor = flipped ? "black" : "white";
  const topName = flipped ? whiteName : blackName;
  const bottomName = flipped ? blackName : whiteName;
  const topPhoto = flipped ? whitePhotoURL : blackPhotoURL;
  const bottomPhoto = flipped ? blackPhotoURL : whitePhotoURL;

  const isActive = state?.status === "active";
  const topActive = isActive && state?.turn === topColor;
  const bottomActive = isActive && state?.turn === bottomColor;

  return (
    <Link
      href={`/play/live/${gameId}`}
      className="group flex flex-col overflow-hidden rounded-card border border-ink/10 bg-canvas shadow-sm transition-shadow hover:shadow-md hover:border-brand/30"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-ink/8 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-danger animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-wide text-danger">Live</span>
          <span className="text-[10px] text-muted">· Board {boardNumber}</span>
        </div>
        <Maximize2 className="h-3.5 w-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
      </div>

      {/* Top player (black by default) */}
      <PlayerRow
        name={topName}
        photoURL={topPhoto}
        ms={clocks[topColor]}
        active={topActive}
      />

      {/* Board */}
      <div className="relative aspect-square w-full overflow-hidden">
        <BoardThumbnail
          fen={state?.fen}
          flipped={flipped}
          className="h-full w-full rounded-none border-0 shadow-none"
        />
        {!state && (
          <div className="absolute inset-0 flex items-center justify-center bg-canvas/60">
            <span className="text-xs text-muted">Connecting…</span>
          </div>
        )}
        {state?.status === "finished" && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/40 backdrop-blur-sm">
            <span className="rounded-md bg-canvas px-3 py-1 text-xs font-bold text-ink shadow">
              {state.result?.result === "draw"
                ? "½ – ½"
                : state.result?.result === "white"
                ? "1 – 0"
                : "0 – 1"}
            </span>
          </div>
        )}
      </div>

      {/* Bottom player (white by default) */}
      <PlayerRow
        name={bottomName}
        photoURL={bottomPhoto}
        ms={clocks[bottomColor]}
        active={bottomActive}
      />
    </Link>
  );
}
