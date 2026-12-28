"use client";

import { cn } from "@/lib/cn";
import type { MoveAnalysis } from "@/lib/gameAnalyzer";

const MARK: Partial<
  Record<MoveAnalysis["classification"], { glyph: string; className: string }>
> = {
  brilliant: { glyph: "!!", className: "bg-[#1baca6] text-white" },
  inaccuracy: { glyph: "?!", className: "bg-[#e69d00] text-white" },
  mistake: { glyph: "?", className: "bg-[#e6912c] text-white" },
  blunder: { glyph: "??", className: "bg-[#ca3431] text-white" },
};

export function squareOverlayStyle(
  square: string,
  orientation: "white" | "black",
  size = 8,
): { left: string; top: string; width: string; height: string } | null {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  if (file < 0 || file >= size || Number.isNaN(rank) || rank < 0 || rank >= size) return null;
  const col = orientation === "white" ? file : size - 1 - file;
  const row = orientation === "white" ? size - 1 - rank : rank;
  const cell = 100 / size;
  return {
    left: `${col * cell}%`,
    top: `${row * cell}%`,
    width: `${cell}%`,
    height: `${cell}%`,
  };
}

export function MoveQualityMark({
  square,
  classification,
  orientation = "white",
  size = 8,
}: {
  square: string;
  classification: MoveAnalysis["classification"];
  orientation?: "white" | "black";
  size?: number;
}) {
  const mark = MARK[classification];
  const box = squareOverlayStyle(square, orientation, size);
  if (!mark || !box) return null;

  return (
    <div className="pointer-events-none absolute z-20" style={box} aria-hidden>
      <span
        className={cn(
          "absolute right-0 top-0 flex h-[42%] min-w-[42%] translate-x-[18%] -translate-y-[18%] items-center justify-center rounded-full border-[2.5px] border-white px-[18%] font-black leading-none shadow-[0_1px_3px_rgba(0,0,0,0.45)]",
          mark.className,
        )}
        style={{ fontSize: "clamp(10px, 3.8cqw, 22px)" }}
      >
        {mark.glyph}
      </span>
    </div>
  );
}
