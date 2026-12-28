"use client";

import type { Color, PieceSymbol } from "chess.js";
import { Eraser } from "lucide-react";
import { ChessPiece } from "@/components/chess/ChessPiece";
import { cn } from "@/lib/cn";
import type { SetupPiece } from "@/lib/setupPosition";

const TYPES: PieceSymbol[] = ["k", "q", "r", "b", "n", "p"];
const COLORS: Color[] = ["w", "b"];

export type Brush = SetupPiece | "erase" | null;

function sameBrush(a: Brush, b: SetupPiece) {
  return a !== null && a !== "erase" && a.type === b.type && a.color === b.color;
}

export function PiecePalette({
  brush,
  onChange,
}: {
  brush: Brush;
  onChange: (next: Brush) => void;
}) {
  return (
    <div className="space-y-2">
      {COLORS.map((color) => (
        <div
          key={color}
          className="grid grid-cols-6 gap-1"
          role="group"
          aria-label={color === "w" ? "White pieces" : "Black pieces"}
        >
          {TYPES.map((type) => {
            const piece = { type, color };
            const selected = sameBrush(brush, piece);
            return (
              <button
                key={`${color}${type}`}
                type="button"
                aria-pressed={selected}
                aria-label={`${color === "w" ? "White" : "Black"} ${type}`}
                onClick={() => onChange(selected ? null : piece)}
                className={cn(
                  "flex aspect-square w-full items-center justify-center rounded-control border bg-surface p-0.5 transition-colors",
                  selected
                    ? "border-brand bg-brand-tint"
                    : "border-ink/10 hover:border-brand/50 hover:bg-brand-tint/60",
                )}
              >
                <ChessPiece type={type} color={color} className="h-full w-full" />
              </button>
            );
          })}
        </div>
      ))}
      <button
        type="button"
        aria-pressed={brush === "erase"}
        onClick={() => onChange(brush === "erase" ? null : "erase")}
        className={cn(
          "flex h-9 w-full items-center justify-center gap-1.5 rounded-control border text-xs font-medium",
          brush === "erase"
            ? "border-brand bg-brand-tint text-ink"
            : "border-ink/10 text-muted hover:border-brand/50 hover:bg-brand-tint/60",
        )}
      >
        <Eraser className="h-3.5 w-3.5" aria-hidden />
        Remove
      </button>
    </div>
  );
}
