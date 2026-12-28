"use client";

import { useMemo } from "react";
import { UserAvatar } from "../UserAvatar";
import { cn } from "../../lib/cn";
import { ChessPiece, type PieceColor, type PieceType } from "./ChessPiece";

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const PIECE_ORDER = ["q", "r", "b", "n", "p"];

interface PlayerBarProps {
  name: string;
  side: "w" | "b";
  time: number | null;
  isActive: boolean;
  capturedPieces: string[];
  materialDiff: number;
  photoURL?: string;
  compact?: boolean;
  showCaptures?: boolean;
}

function formatTime(ms: number): string {
  if (ms <= 0) return "0:00";
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

/**
 * Presentational only: the countdown itself is owned by the game screen so a
 * single clock drives both bars and the timeout result.
 */
export default function PlayerBar({ name, side, time, isActive, capturedPieces, materialDiff, photoURL, compact = false, showCaptures = true }: PlayerBarProps) {
  const isLow = time !== null && time < 30_000 && time > 0;

  const sortedCaptured = useMemo(
    () => [...capturedPieces].sort((a, b) => PIECE_ORDER.indexOf(a) - PIECE_ORDER.indexOf(b)),
    [capturedPieces],
  );

  const captures = (
    <div className={cn("flex max-w-full items-center gap-0.5 overflow-hidden", compact ? "h-4" : "h-5 sm:h-6")}>
      {sortedCaptured.map((p, i) => (
        <ChessPiece
          key={i}
          type={p as PieceType}
          color={(side === "w" ? "b" : "w") as PieceColor}
          className={compact ? "h-4 w-4 shrink-0" : "h-5 w-5 shrink-0 sm:h-6 sm:w-6"}
        />
      ))}
      {materialDiff > 0 && (
        <span className="ml-1 shrink-0 font-mono text-[10px] font-medium text-muted">+{materialDiff}</span>
      )}
    </div>
  );

  return (
    <div
      className={cn(
        "flex w-full shrink-0 items-center justify-between gap-2",
        compact ? "h-9" : "min-h-10 py-0.5 sm:min-h-12 sm:py-1",
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        <UserAvatar name={name} photoURL={photoURL} size="xs" className="sm:h-8 sm:w-8 sm:text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium leading-tight text-ink sm:text-sm">{name}</p>
          {compact || !showCaptures ? null : captures}
        </div>
        {compact && showCaptures ? captures : null}
      </div>

      {time !== null && (
        <div
          className={cn(
            "min-w-[4.75rem] shrink-0 rounded-control border px-2 py-0.5 text-center font-mono text-base font-bold tabular-nums transition-colors sm:px-3 sm:py-1 sm:text-lg",
            isActive
              ? isLow
                ? "border-danger bg-danger text-white"
                : "border-brand bg-ink text-brand"
              : "border-ink/10 bg-surface text-muted",
          )}
        >
          {formatTime(time)}
        </div>
      )}
    </div>
  );
}

export function getCapturedPieces(fen: string): { white: string[]; black: string[]; whiteDiff: number; blackDiff: number } {
  const initial: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const counts = { w: { ...initial }, b: { ...initial } };

  const board = fen?.split(" ")?.[0];
  if (!board) {
    return { white: [], black: [], whiteDiff: 0, blackDiff: 0 };
  }
  for (const ch of board) {
    if (ch === "/" || (ch >= "1" && ch <= "8")) continue;
    const color = ch === ch.toUpperCase() ? "w" : "b";
    const piece = ch.toLowerCase();
    if (piece === "k") continue;
    if (counts[color][piece] !== undefined) counts[color][piece]--;
  }

  const white: string[] = [];
  const black: string[] = [];
  let whiteVal = 0;
  let blackVal = 0;

  for (const p of PIECE_ORDER) {
    for (let i = 0; i < counts.b[p]; i++) { white.push(p); whiteVal += PIECE_VALUES[p]; }
    for (let i = 0; i < counts.w[p]; i++) { black.push(p); blackVal += PIECE_VALUES[p]; }
  }

  return { white, black, whiteDiff: Math.max(0, whiteVal - blackVal), blackDiff: Math.max(0, blackVal - whiteVal) };
}
