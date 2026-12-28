"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import Board from "@/components/chess/Board";
import { BoardStage } from "@/components/chess/BoardStage";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import { Container } from "@/components/PageShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Confetti } from "@/components/Confetti";
import { BrandBubble } from "@/components/BrandBubble";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { cn } from "@/lib/cn";
import type { DailyTactic } from "@/lib/puzzles/lichess";
import { fenIsReadyPuzzleStart } from "@/lib/puzzles/playable";
import { playMoveResultSound, playSound } from "@/lib/moveSound";
import { playUserMove } from "@/lib/promotion";

export default function DailyTacticPage() {
  const [tactic, setTactic] = useState<DailyTactic | null>(null);
  const [error, setError] = useState("");
  const [fen, setFen] = useState("");
  const [ply, setPly] = useState(0);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [solved, setSolved] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [miss, setMiss] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/puzzles/daily", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Could not load today’s tactic.");
        return res.json() as Promise<DailyTactic>;
      })
      .then((data) => {
        if (cancelled) return;
        if (!fenIsReadyPuzzleStart(data.fen)) {
          setError("Today’s tactic is not a legal position to play.");
          return;
        }
        setTactic(data);
        setFen(data.fen);
        setPly(0);
        setSolved(false);
        setShowWin(false);
        setMiss(false);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load today’s tactic.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const game = useMemo(() => {
    if (!fen) return new Chess();
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);

  const solverColor = game.turn();

  const onMove = useCallback(
    (move: { from: Square; to: Square; promotion?: string }) => {
      if (!tactic || solved) return false;
      const chess = new Chess(fen);
      const played = playUserMove(chess, move);
      if (!played) return false;
      const expected = tactic.moves[ply];
      const mated =
        chess.isCheckmate() || chess.isStalemate() || played.captured === "k";
      if ((!expected || played.san !== expected) && !mated) {
        playSound("illegal");
        setMiss(true);
        return false;
      }
      setMiss(false);
      playMoveResultSound(played, {
        check: chess.inCheck(),
        gameOver: chess.isCheckmate() || chess.isStalemate(),
      });
      setLastMove({ from: played.from as Square, to: played.to as Square });
      if (chess.isCheckmate() || chess.isStalemate() || played.captured === "k") {
        setFen(chess.fen());
        setPly(tactic.moves.length);
        setSolved(true);
        setShowWin(true);
        return true;
      }
      let nextPly = ply + 1;
      const reply = tactic.moves[nextPly];
      if (reply) {
        const answered = chess.move(reply);
        if (answered) {
          playMoveResultSound(answered, {
            check: chess.inCheck(),
            gameOver: chess.isCheckmate() || chess.isStalemate(),
          });
          setLastMove({ from: answered.from as Square, to: answered.to as Square });
          nextPly += 1;
        }
      }
      setFen(chess.fen());
      setPly(nextPly);
      if (nextPly >= tactic.moves.length) {
        setSolved(true);
        setShowWin(true);
      }
      return true;
    },
    [fen, ply, solved, tactic],
  );

  if (error) {
    return (
      <Container size="md" className="py-10">
        <EmptyState
          title="Tactic unavailable"
          description={error}
          action={
            <Button asChild variant="outline">
              <Link href="/puzzles">Back to puzzles</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  const boardMax =
    "mx-auto w-full min-w-0 max-w-[min(100%,calc(100dvh-var(--nav-h)-var(--tab-h)-10rem))] lg:max-w-[min(100%,calc(100dvh-var(--nav-h)-8rem))]";

  if (!tactic) {
    return (
      <Container size="lg" className="py-10">
        <Skeleton className={`${boardMax} aspect-square rounded-card`} mark />
      </Container>
    );
  }

  return (
    <div
      ref={stageRef}
      className={cn("flex min-h-0 flex-col overflow-hidden bg-canvas", BOARD_STAGE_FS)}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      <Confetti active={solved} intensity="full" />
      {showWin ? (
        <div
          className="abc-win-overlay fixed inset-0 z-[90] flex items-end justify-center bg-brand/30 p-3 sm:items-center sm:p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="daily-solved-title"
            className="abc-win-card w-full max-w-md space-y-4 rounded-card border border-ink/10 bg-surface p-5 text-center shadow-hard-lg sm:p-8"
          >
            <BrandBubble className="justify-center" message="You found it!" />
            <h2 id="daily-solved-title" className="text-display text-3xl tracking-tight sm:text-4xl">
              Solved!
            </h2>
            <p className="text-base font-bold text-ink">Today’s tactic is done.</p>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <Button asChild className="flex-1">
                <Link href="/puzzles">More puzzles</Link>
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <Link href="/">Home</Link>
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowWin(false)}>
              See the board
            </Button>
          </div>
        </div>
      ) : null}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 px-3 py-2 sm:px-4">
        <div className="min-w-0">
          <p className="text-eyebrow">Today</p>
          <h1 className="text-display text-xl tracking-tight sm:text-2xl">Today’s tactic</h1>
          <p className="mt-0.5 text-sm text-muted">
            {solverColor === "b" ? "Black" : "White"} to play · {tactic.theme}
          </p>
        </div>
        <BoardToolbar
          extra={
            <BoardFullscreenButton
              active={isFullscreen}
              onToggle={toggleFullscreen}
              supported={fullscreenOk}
            />
          }
        />
      </div>
      <BoardStage className="px-3">
          <Board
            game={game}
            onMove={onMove}
            playerColor={solverColor}
            lastMove={lastMove}
            flipped={solverColor === "b"}
            disabled={solved || game.isCheckmate() || game.isStalemate()}
          />
      </BoardStage>
      <div className="shrink-0 space-y-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1 sm:px-4">
        {solved ? (
          <div className="rounded-control border border-brand/50 bg-brand/35 px-3 py-2 text-center">
            <p className="text-base font-semibold tracking-tight text-ink">Solved!</p>
            <p className="text-sm font-bold text-ink/80">Today’s tactic is done.</p>
          </div>
        ) : (
          <p className="text-center text-sm font-bold text-muted">
            {game.isCheckmate()
              ? "Checkmate."
              : miss
                ? "Not that move. Try again."
                : "Find the next move."}
          </p>
        )}
        <div className="flex justify-center gap-2">
          <Button asChild variant="outline">
            <Link href="/puzzles">More puzzles</Link>
          </Button>
          <Button asChild>
            <Link href="/">Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
