"use client";

import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useMemo } from "react";
import { BoardCoordShell, filesAndRanksFor } from "@/components/chess/BoardCoordShell";
import { BoardFrame } from "@/components/chess/BoardFrame";
import { ChessPiece } from "@/components/chess/ChessPiece";
import { cn } from "@/lib/cn";
import { useBoardTheme } from "@/lib/boardTheme";
import { unlockAudio } from "@/lib/moveSound";
import { COORD_START_FEN } from "@/lib/coordinates";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export function CoordinatesBoard({
  orientation,
  showCoordinates,
  showPieces,
  current,
  next,
  mode,
  playing,
  wrong,
  onSquare,
}: {
  orientation: "white" | "black";
  showCoordinates: boolean;
  showPieces: boolean;
  current: string;
  next: string;
  mode: "findSquare" | "nameSquare";
  playing: boolean;
  wrong: boolean;
  onSquare: (square: string) => void;
}) {
  const { theme } = useBoardTheme();
  const labels = filesAndRanksFor(orientation);
  const viewFiles = orientation === "black" ? [...FILES].reverse() : [...FILES];
  const viewRanks = orientation === "black" ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];

  const pieces = useMemo(() => {
    if (!showPieces) return [];
    const game = new Chess(COORD_START_FEN);
    const list: { square: Square; type: PieceSymbol; color: "w" | "b" }[] = [];
    for (const row of game.board()) {
      for (const cell of row) {
        if (cell) list.push({ square: cell.square, type: cell.type, color: cell.color });
      }
    }
    return list;
  }, [showPieces]);

  return (
    <BoardCoordShell show={showCoordinates} files={labels.files} ranks={labels.ranks}>
      <BoardFrame>
        <div
          data-board-theme={theme}
          className={cn("abc-board relative", wrong && "abc-coord-wrong")}
          role="grid"
          aria-label="Coordinate trainer board"
          onPointerDownCapture={() => unlockAudio()}
        >
          {viewRanks.map((rank, row) =>
            viewFiles.map((file, col) => {
              const sq = `${file}${rank}`;
              const isLight = (row + col) % 2 === 0;
              const named = mode === "nameSquare" && playing && sq === current;
              const upcoming = mode === "nameSquare" && playing && sq === next;
              return (
                <button
                  key={sq}
                  type="button"
                  role="gridcell"
                  aria-label={sq}
                  disabled={!playing || mode !== "findSquare"}
                  onClick={() => onSquare(sq)}
                  className={cn(
                    "absolute appearance-none border-0 p-0 touch-manipulation",
                    isLight ? "bg-[var(--abc-board-light)]" : "bg-[var(--abc-board-dark)]",
                    playing && mode === "findSquare" ? "cursor-pointer" : "cursor-default",
                  )}
                  style={{
                    left: `${col * 12.5}%`,
                    top: `${row * 12.5}%`,
                    width: "12.5%",
                    height: "12.5%",
                  }}
                >
                  {named ? <span className="absolute inset-0 bg-[var(--abc-board-last)]" /> : null}
                  {upcoming ? <span className="absolute inset-[18%] rounded-full border-2 border-success/50" /> : null}
                </button>
              );
            }),
          )}

          {pieces.map(({ square, type, color }) => {
            const file = square.charCodeAt(0) - 97;
            const rank = Number(square[1]) - 1;
            const col = orientation === "black" ? 7 - file : file;
            const row = orientation === "black" ? rank : 7 - rank;
            return (
              <div
                key={square}
                className="pointer-events-none absolute p-[0.5%]"
                style={{
                  left: `${col * 12.5}%`,
                  top: `${row * 12.5}%`,
                  width: "12.5%",
                  height: "12.5%",
                }}
              >
                <ChessPiece
                  type={type}
                  color={color}
                  className="h-full w-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]"
                />
              </div>
            );
          })}

          {playing && mode === "findSquare" && current ? (
            <svg className="abc-coord-overlay" viewBox="0 0 100 100" aria-hidden>
              <text className="abc-coord-current" x="50" y="54" textAnchor="middle">
                {current}
              </text>
              {next ? (
                <text className="abc-coord-next" x="78" y="40" textAnchor="middle">
                  {next}
                </text>
              ) : null}
            </svg>
          ) : null}
        </div>
      </BoardFrame>
    </BoardCoordShell>
  );
}
