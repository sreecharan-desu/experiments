"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Wifi, WifiOff } from "lucide-react";
import { UserAvatar } from "../UserAvatar";
import { cn } from "../../lib/cn";
import { isProfileHandle, profilePath } from "../../lib/username";
import { ChessPiece, type PieceColor, type PieceType } from "./ChessPiece";

const PIECE_ORDER = ["q", "r", "b", "n", "p"];

function format(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 100) / 10);
  const minutes = Math.floor(total / 60);
  const seconds = total - minutes * 60;
  // Show tenths only in the last 20 seconds, where they actually matter.
  return total < 20
    ? `${minutes}:${seconds.toFixed(1).padStart(4, "0")}`
    : `${minutes}:${String(Math.floor(seconds)).padStart(2, "0")}`;
}

export function PlayerClock({
  username,
  profileUsername,
  rating,
  timeMs,
  active,
  connected = true,
  lowTimeMs = 30_000,
  side = "w",
  capturedPieces = [],
  materialDiff = 0,
  photoURL,
  className,
}: {
  username: string;
  /** When set, the name links to vinirjichess.org/{username}. */
  profileUsername?: string;
  rating?: number;
  timeMs: number;
  active: boolean;
  connected?: boolean;
  lowTimeMs?: number;
  /** Which side this bar represents — sets captured-piece colour. */
  side?: "w" | "b";
  capturedPieces?: string[];
  materialDiff?: number;
  photoURL?: string;
  className?: string;
}) {
  const low = timeMs <= lowTimeMs;

  const sortedCaptured = useMemo(
    () => [...capturedPieces].sort((a, b) => PIECE_ORDER.indexOf(a) - PIECE_ORDER.indexOf(b)),
    [capturedPieces],
  );
  const href =
    profileUsername && isProfileHandle(profileUsername) ? profilePath(profileUsername) : null;

  return (
    <div
      className={cn(
        "flex min-h-[2.75rem] items-center justify-between gap-2 rounded-control border px-2 py-1 transition-colors duration-150 sm:min-h-[3.25rem] sm:gap-3 sm:px-3 sm:py-1.5",
        active ? "border-brand bg-brand/50" : "border-ink/10 bg-surface",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <UserAvatar
          name={username.replace(/\s·\sbot$/i, "")}
          photoURL={photoURL}
          size="xs"
        />
        <div className="min-w-0">
          {href ? (
            <Link href={href} className="truncate text-sm font-bold leading-tight hover:underline">
              {username}
            </Link>
          ) : (
            <p className="truncate text-sm font-bold leading-tight">{username}</p>
          )}
          {rating !== undefined ? (
            <p className="text-xs text-muted tabular">{rating}</p>
          ) : null}
          <div className="flex h-4 max-w-full items-center gap-0.5 overflow-hidden sm:h-5">
            {sortedCaptured.map((p, i) => (
              <ChessPiece
                key={`${p}-${i}`}
                type={p as PieceType}
                color={(side === "w" ? "b" : "w") as PieceColor}
                className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"
              />
            ))}
            {materialDiff > 0 ? (
              <span className="ml-0.5 shrink-0 font-mono text-[10px] font-medium text-muted">
                +{materialDiff}
              </span>
            ) : null}
          </div>
        </div>
        {connected ? (
          <Wifi className="h-3.5 w-3.5 shrink-0 text-success" aria-label="Connected" />
        ) : (
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-danger" aria-label="Disconnected" />
        )}
      </div>

      <output
        aria-label={`${username} time remaining`}
        className={cn(
          "shrink-0 font-mono text-lg font-bold tabular tracking-tight sm:text-xl",
          low && active ? "animate-pulse text-danger" : low ? "text-danger" : "text-ink",
        )}
      >
        {format(timeMs)}
      </output>
    </div>
  );
}
