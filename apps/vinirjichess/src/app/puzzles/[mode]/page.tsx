"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useRef } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Flame, RotateCcw, X } from "lucide-react";
import Board from "@/components/chess/Board";
import { BoardStage } from "@/components/chess/BoardStage";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import { Container } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Confetti } from "@/components/Confetti";
import { usePuzzleRun } from "@/hooks/usePuzzleRun";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { PUZZLE_MODES, type PuzzleMode } from "@/server/types/Puzzle";
import { cn } from "@/lib/cn";

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export default function PuzzleModePage() {
  const { mode } = useParams<{ mode: string }>();
  if (!(mode in PUZZLE_MODES)) notFound();
  return <PuzzleRunner mode={mode as PuzzleMode} />;
}

function PuzzleRunner({ mode }: { mode: PuzzleMode }) {
  const {
    config,
    phase,
    error,
    game,
    puzzle,
    lastMove,
    feedback,
    positionOver,
    timeLeft,
    clockStarted,
    introPending,
    streak,
    strikes,
    solvedCount,
    summary,
    finish,
    finishReview,
    retryReview,
    continueReview,
    reviewFeedback,
    reviewLastMove,
    playAgain,
    miss,
    runMisses,
    reviewMiss,
    reviewGame,
    reviewIndex,
    setReviewIndex,
    continueAfterMiss,
    continueAfterSolve,
    retryCurrent,
    jumpAhead,
    setJumpAhead,
    isStorm,
    solverColor,
    onMove,
  } = usePuzzleRun(mode);
  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);

  if (phase === "error") {
    return (
      <Container size="md" className="py-10">
        <EmptyState
          title="Puzzles unavailable"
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

  if (phase === "loading") {
    return (
      <Container size="lg" className="py-8">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <Skeleton className="aspect-square w-full rounded-card" mark />
          <Skeleton className="h-48 rounded-card" mark />
        </div>
      </Container>
    );
  }

  const lowTime = clockStarted && timeLeft <= 15_000;
  const reviewing = phase === "review";
  const boardGame = reviewing ? reviewGame : game;

  return (
    <div
      ref={stageRef}
      className={cn("flex min-h-0 flex-col overflow-hidden bg-canvas", BOARD_STAGE_FS)}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/puzzles">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Puzzles
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Badge tone="brand">{config.name}</Badge>
          <BoardFullscreenButton
            active={isFullscreen}
            onToggle={toggleFullscreen}
            supported={fullscreenOk}
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden px-3 pb-3 lg:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <BoardStage>
              <Board
                game={boardGame}
                onMove={onMove}
                flipped={reviewing ? reviewMiss?.fen.split(/\s+/)[1] === "b" : solverColor === "b"}
                playerColor={reviewing ? "both" : solverColor}
                lastMove={reviewing ? reviewLastMove : lastMove}
                positionKey={
                  reviewing ? `review-${reviewIndex}` : (puzzle?.puzzleId ?? "empty")
                }
                disabled={
                  reviewing
                    ? reviewFeedback !== "none"
                    : (phase !== "running" && phase !== "ready") ||
                      feedback !== "none" ||
                      positionOver ||
                      introPending
                }
                highlights={
                  !reviewing && feedback === "wrong" && miss
                    ? [miss.from, miss.to]
                    : undefined
                }
              />
          </BoardStage>
          <BoardToolbar className="mt-1 shrink-0" />
        </div>

        <div className="max-h-[28%] space-y-3 overflow-y-auto lg:max-h-none lg:h-full lg:w-[18rem] lg:shrink-0">
          <Card elevation="lifted">
            <CardBody className="space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-eyebrow text-muted">Time</span>
                <output
                  aria-label="Time remaining"
                  className={cn(
                    "font-mono text-2xl font-bold tabular sm:text-3xl",
                    lowTime ? "text-danger" : "text-ink",
                  )}
                >
                  {formatClock(
                    clockStarted || phase === "finished" || phase === "review"
                      ? timeLeft
                      : config.durationMs,
                  )}
                </output>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="surface-row py-2">
                  <p className="text-eyebrow text-muted">Solved</p>
                  <p className="font-mono text-xl font-bold tabular">{solvedCount}</p>
                </div>
                <div className="surface-row py-2">
                  <p className="text-eyebrow text-muted">Streak</p>
                  <p className="flex items-center justify-center gap-1 font-mono text-xl font-bold tabular">
                    {streak >= 3 ? (
                      <Flame className="h-4 w-4 text-brand" aria-hidden />
                    ) : null}
                    {streak}
                  </p>
                </div>
              </div>

              {config.strikes !== null ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-eyebrow text-muted">Mistakes</span>
                  <span className="flex gap-1">
                    {Array.from({ length: config.strikes }).map((_, i) => (
                      <X
                        key={i}
                        className={cn(
                          "h-4 w-4",
                          i < strikes ? "text-danger" : "text-ink/20",
                        )}
                        aria-hidden
                      />
                    ))}
                  </span>
                  <span className="sr-only">
                    {strikes} of {config.strikes} mistakes used
                  </span>
                </div>
              ) : null}

              <div aria-live="polite" className="min-h-5 space-y-2">
                {feedback === "right" ? (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-success">
                      <Check className="h-4 w-4" aria-hidden />
                      Solved
                    </p>
                    {!isStorm && !jumpAhead ? (
                      <Button size="sm" className="w-full" onClick={continueAfterSolve}>
                        Next puzzle
                      </Button>
                    ) : null}
                  </div>
                ) : null}
                {feedback === "wrong" && miss && !isStorm ? (
                  <div className="space-y-2 rounded-control border border-danger/25 bg-danger-tint px-3 py-2">
                    <p className="text-sm font-bold text-danger">
                      {miss.played} is not the best move
                    </p>
                    {miss.hint ? <p className="text-sm text-muted">{miss.hint}</p> : null}
                    <p className="text-sm leading-relaxed">
                      The line starts with{" "}
                      <span className="font-mono font-bold">{miss.correct}</span>.
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button size="sm" variant="outline" className="w-full" onClick={retryCurrent}>
                        <RotateCcw className="h-4 w-4" aria-hidden />
                        Try again
                      </Button>
                      <Button size="sm" className="w-full" onClick={continueAfterMiss}>
                        Next puzzle
                      </Button>
                    </div>
                  </div>
                ) : null}
                {feedback === "wrong" && miss && isStorm ? (
                  <p className="text-center text-sm font-bold text-danger">
                    {miss.played} is not it — next puzzle…
                  </p>
                ) : null}
              </div>
            </CardBody>
          </Card>

          {phase === "running" || phase === "ready" ? (
            <>
              {puzzle ? (
                <p className="text-center text-sm text-muted">
                  {feedback === "right"
                    ? `Solved · rated ${puzzle.rating}`
                    : positionOver
                      ? game.isStalemate()
                        ? `Draw · rated ${puzzle.rating}`
                        : `Checkmate · rated ${puzzle.rating}`
                      : `${solverColor === "w" ? "White" : "Black"} to play · rated ${puzzle.rating}`}
                </p>
              ) : null}
              {!isStorm ? (
                <label className="flex cursor-pointer items-start gap-2 rounded-control border border-ink/10 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={jumpAhead}
                    onChange={(e) => setJumpAhead(e.target.checked)}
                  />
                  <span>
                    {jumpAhead ? "Turn off jump" : "Jump ahead"}
                    <span className="mt-0.5 block text-xs text-muted">
                      {jumpAhead
                        ? "Uncheck to tap Next after each solve and review misses."
                        : "Check to auto-advance after each solve."}
                    </span>
                  </span>
                </label>
              ) : null}
              <Button variant="outline" size="sm" className="w-full" onClick={() => void finish()}>
                End run
              </Button>
            </>
          ) : null}

          {phase === "finished" || reviewing ? (
            <Card elevation="lifted">
              <CardBody className="space-y-3">
                <p className="text-lg font-medium">
                  {reviewing ? "Failed puzzles" : "Run complete"}
                </p>
                {reviewing && reviewMiss ? (
                  <div className="space-y-2 rounded-control border border-danger/25 bg-danger-tint px-3 py-2 text-sm">
                    <p className="font-bold text-danger">
                      Failed {reviewIndex + 1} of {runMisses.length}
                    </p>
                    <p>
                      You played <span className="font-mono font-bold">{reviewMiss.played}</span>.
                      Play the line now.
                    </p>
                    {reviewMiss.hint ? (
                      <p className="text-muted">{reviewMiss.hint}</p>
                    ) : null}
                    {reviewFeedback === "wrong" ? (
                      <Button size="sm" className="w-full" onClick={retryReview}>
                        Try again
                      </Button>
                    ) : null}
                    {reviewFeedback === "right" ? (
                      <Button size="sm" className="w-full" onClick={continueReview}>
                        {reviewIndex >= runMisses.length - 1 ? "Done" : "Next failed puzzle"}
                      </Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reviewIndex <= 0}
                          onClick={() => setReviewIndex(reviewIndex - 1)}
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden />
                          Prev
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reviewIndex >= runMisses.length - 1}
                          onClick={() => setReviewIndex(reviewIndex + 1)}
                        >
                          Skip
                          <ChevronRight className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                    )}
                  </div>
                ) : null}
                {summary ? (
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted">Solved</dt>
                      <dd className="font-mono font-bold tabular">{summary.solved}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Missed</dt>
                      <dd className="font-mono font-bold tabular">{summary.missed}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Best streak</dt>
                      <dd className="font-mono font-bold tabular">{summary.bestStreak}</dd>
                    </div>
                    {summary.ratingAfter > 0 ? (
                      <div className="flex justify-between border-t-2 border-ink/10 pt-1">
                        <dt className="text-muted">Puzzle rating</dt>
                        <dd className="font-mono font-bold tabular">
                          {summary.ratingBefore} → {summary.ratingAfter}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                ) : (
                  <Skeleton className="h-20" />
                )}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    className="w-full sm:flex-1"
                    onClick={reviewing ? finishReview : playAgain}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden />
                    {reviewing ? "Done reviewing" : "Play again"}
                  </Button>
                  {!reviewing ? (
                    <Button asChild variant="outline" className="w-full sm:flex-1">
                      <Link href="/puzzles">Leaderboard</Link>
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      className="w-full sm:flex-1"
                      onClick={() => playAgain()}
                    >
                      Play again
                    </Button>
                  )}
                </div>
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
      <Confetti
        active={phase === "finished" && (summary?.solved ?? solvedCount) > 0}
        intensity="full"
      />
    </div>
  );
}
