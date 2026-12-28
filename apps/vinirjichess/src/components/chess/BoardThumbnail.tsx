"use client";

import { useMemo } from "react";
import { ChessPiece, type PieceColor, type PieceType } from "./ChessPiece";
import { useBoardTheme } from "@/lib/boardTheme";
import { cn } from "@/lib/cn";

type Cell = { type: PieceType; color: PieceColor } | null;

function cellsFromFen(fen: string): Cell[][] {
  const placement = fen.trim().split(/\s+/)[0] ?? "";
  const ranks = placement.split("/");
  const board: Cell[][] = [];
  for (let r = 0; r < 8; r += 1) {
    const row: Cell[] = [];
    const rank = ranks[r] ?? "";
    for (const ch of rank) {
      if (ch >= "1" && ch <= "8") {
        for (let n = 0; n < Number(ch); n += 1) row.push(null);
        continue;
      }
      const color: PieceColor = ch === ch.toLowerCase() ? "b" : "w";
      const type = ch.toLowerCase() as PieceType;
      if ("pnbrqk".includes(type)) row.push({ type, color });
    }
    while (row.length < 8) row.push(null);
    board.push(row.slice(0, 8));
  }
  while (board.length < 8) board.push(Array.from({ length: 8 }, () => null));
  return board.slice(0, 8);
}

export function BoardThumbnail({
  fen,
  flipped = false,
  className,
  label,
}: {
  fen?: string;
  flipped?: boolean;
  className?: string;
  label?: string;
}) {
  const { theme } = useBoardTheme();
  const cells = useMemo(
    () => cellsFromFen(fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"),
    [fen],
  );
  const ranks = flipped ? cells.slice().reverse() : cells;

  return (
    <div
      data-board-theme={theme}
      role="img"
      aria-label={label ?? "Final position"}
      className={cn(
        "grid aspect-square shrink-0 overflow-hidden rounded-[4px] border border-ink/15 shadow-sm",
        className ?? "h-14 w-14",
      )}
      style={{ gridTemplateColumns: "repeat(8, 1fr)", gridTemplateRows: "repeat(8, 1fr)" }}
    >
      {ranks.map((rank, ri) => {
        const files = flipped ? rank.slice().reverse() : rank;
        return files.map((piece, fi) => {
          const isLight = (ri + fi) % 2 === 0;
          return (
            <div
              key={`${ri}-${fi}`}
              className={isLight ? "bg-[var(--abc-board-light)]" : "bg-[var(--abc-board-dark)]"}
            >
              {piece ? (
                <ChessPiece type={piece.type} color={piece.color} className="h-full w-full p-[4%]" />
              ) : null}
            </div>
          );
        });
      })}
    </div>
  );
}
