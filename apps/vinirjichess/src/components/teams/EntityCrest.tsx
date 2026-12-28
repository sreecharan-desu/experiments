"use client";

import { cn } from "@/lib/cn";
import { entityGradient, entityInitials, entityKey, hashString } from "@/lib/entityVisuals";
import { CREST_PATHS, CREST_PIECES, type CrestPiece } from "./crestPieces";

function pickPiece(name: string, description?: string | null): CrestPiece {
  return CREST_PIECES[hashString(entityKey(name, description)) % CREST_PIECES.length]!;
}

/** Stylish minimal chess crest — cream/gold well + ink piece mark. */
export function EntityCrest({
  name,
  description,
  size = "md",
  className,
}: {
  name: string;
  description?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const piece = pickPiece(name, description);
  const path = CREST_PATHS[piece];
  const well = entityGradient(name, description);
  const initials = entityInitials(name);
  const box =
    size === "sm"
      ? "h-10 w-10"
      : size === "lg"
        ? "h-16 w-16"
        : size === "xl"
          ? "h-16 w-16 sm:h-20 sm:w-20"
          : "h-12 w-12";

  return (
    <div
      aria-hidden
      title={`${initials} · ${piece}`}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[0.9rem] border border-ink/12 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.45),0_1px_2px_rgba(23,23,23,0.06)]",
        box,
        className,
      )}
      style={well}
    >
      {/* soft inner ring */}
      <span
        className="pointer-events-none absolute inset-[3px] rounded-[0.7rem] border border-ink/10"
        aria-hidden
      />
      <svg
        viewBox="0 0 64 64"
        className="relative h-[72%] w-[72%] drop-shadow-[0_1px_0_rgba(255,255,255,0.35)]"
        focusable="false"
      >
        <path d={path} fill="#171717" fillOpacity={0.9} />
      </svg>
    </div>
  );
}
