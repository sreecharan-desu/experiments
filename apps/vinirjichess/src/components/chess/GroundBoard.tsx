"use client";

import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Key } from "chessground/types";
import { Chess } from "chess.js";
import { useEffect, useRef } from "react";
import "chessground/assets/chessground.base.css";
import { BoardCoordShell, filesAndRanksFor } from "@/components/chess/BoardCoordShell";
import { useBoardTheme } from "@/lib/boardTheme";
import { unlockAudio } from "@/lib/moveSound";
import { MoveQualityMark } from "@/components/chess/MoveQualityMark";
import { BestMoveArrow, parseUciMove } from "@/components/chess/BestMoveArrow";
import type { MoveAnalysis } from "@/lib/gameAnalyzer";

export function GroundBoard({
  fen,
  lastMove,
  orientation = "white",
  coordinates = true,
  quality,
  bestMove,
  className,
}: {
  fen: string;
  lastMove?: { from: string; to: string } | null;
  orientation?: "white" | "black";
  coordinates?: boolean;
  quality?: { square: string; classification: MoveAnalysis["classification"] } | null;
  /** Engine best move in UCI (`b8b7`). Drawn as a Chess.com-style arrow. */
  bestMove?: string | null;
  className?: string;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const prevFen = useRef<string | null>(null);
  const { theme } = useBoardTheme();

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    let inCheck = false;
    try {
      inCheck = new Chess(fen).inCheck();
    } catch {
      /* invalid fen */
    }

    apiRef.current = Chessground(el, {
      fen,
      orientation,
      viewOnly: true,
      coordinates: false,
      lastMove: lastMove ? ([lastMove.from, lastMove.to] as Key[]) : undefined,
      highlight: { lastMove: true, check: true },
      check: inCheck,
      animation: { enabled: true, duration: 220 },
      draggable: { enabled: false },
      selectable: { enabled: false },
    });
    prevFen.current = fen;

    const ro = new ResizeObserver(() => apiRef.current?.redrawAll());
    ro.observe(el);
    return () => {
      ro.disconnect();
      apiRef.current?.destroy();
      apiRef.current = null;
      prevFen.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;

    let inCheck = false;
    try {
      inCheck = new Chess(fen).inCheck();
    } catch {
      /* invalid fen */
    }

    const samePosition = prevFen.current === fen;
    prevFen.current = fen;

    api.set({
      fen,
      orientation,
      coordinates: false,
      lastMove: lastMove ? ([lastMove.from, lastMove.to] as Key[]) : undefined,
      check: inCheck,
      animation: { enabled: true, duration: samePosition ? 0 : 220 },
    });
  }, [fen, lastMove, orientation]);

  useEffect(() => {
    apiRef.current?.redrawAll();
  }, [theme]);

  const bestArrow = parseUciMove(bestMove);
  const playedBest =
    Boolean(bestArrow && lastMove && lastMove.from === bestArrow.from && lastMove.to === bestArrow.to);
  const labels = filesAndRanksFor(orientation);

  return (
    <BoardCoordShell show={coordinates} files={labels.files} ranks={labels.ranks} className={className}>
      <div
        data-board-theme={theme}
        suppressHydrationWarning
        className="abc-cg-board relative aspect-square w-full overflow-visible [container-type:inline-size]"
        onPointerDownCapture={() => unlockAudio()}
      >
        <div ref={elRef} className="absolute inset-0 h-full w-full overflow-hidden" />
        {bestArrow && !playedBest ? (
          <BestMoveArrow from={bestArrow.from} to={bestArrow.to} orientation={orientation} />
        ) : null}
        {quality ? (
          <MoveQualityMark
            square={quality.square}
            classification={quality.classification}
            orientation={orientation}
          />
        ) : null}
      </div>
    </BoardCoordShell>
  );
}
