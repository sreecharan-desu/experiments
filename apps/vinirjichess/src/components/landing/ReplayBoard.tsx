"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { BoardFrame } from "@/components/chess/BoardFrame";
import { GroundBoard } from "@/components/chess/GroundBoard";
import { cn } from "@/lib/cn";

export function ReplayBoard({
  moves,
  startFen,
  interval = 820,
  holdStart = 700,
  holdEnd = 2200,
  className,
}: {
  moves: string[];
  startFen?: string;
  interval?: number;
  holdStart?: number;
  holdEnd?: number;
  className?: string;
}) {
  const [ply, setPly] = useState(0);

  const { fen, lastMove } = useMemo(() => {
    const game = startFen ? new Chess(startFen) : new Chess();
    let last: { from: string; to: string } | null = null;
    for (let i = 0; i < ply; i++) {
      const played = game.move(moves[i]);
      if (played) last = { from: played.from, to: played.to };
    }
    return { fen: game.fen(), lastMove: last };
  }, [moves, ply, startFen]);

  useEffect(() => {
    const wait = ply === 0 ? holdStart : ply >= moves.length ? holdEnd : interval;
    const id = window.setTimeout(() => {
      setPly((n) => (n >= moves.length ? 0 : n + 1));
    }, wait);
    return () => window.clearTimeout(id);
  }, [holdEnd, holdStart, interval, moves.length, ply]);

  return (
    <BoardFrame className={cn("h-auto w-full", className)}>
      <GroundBoard fen={fen} lastMove={lastMove} className="h-full w-full" />
    </BoardFrame>
  );
}
