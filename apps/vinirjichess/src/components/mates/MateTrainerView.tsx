"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Flame, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import Board from "@/components/chess/Board";
import { BoardStage } from "@/components/chess/BoardStage";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Confetti } from "@/components/Confetti";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import type { MateTrainer } from "@/hooks/useMateTrainer";
import { cn } from "@/lib/cn";
import {
  formatMateClock,
  MATE_STORM_DURATION_MS,
  mateStormBarPercent,
  type MateTrainerMode,
} from "@/lib/mates/mateInOne";

function PuzzleNumberField({
  value,
  total,
  onGo,
  disabled,
}: {
  value: number;
  total: number;
  onGo: (n: number) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number.parseInt(draft, 10);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    onGo(parsed);
  };

  return (
    <form
      className="flex items-center justify-center gap-0.5"
      onSubmit={(event) => {
        event.preventDefault();
        commit();
      }}
    >
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={Math.max(1, total)}
        disabled={disabled || total <= 0}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        aria-label="Go to puzzle number"
        className="h-8 w-[4.25rem] rounded-control border border-ink/15 bg-surface px-1 text-center font-mono text-sm font-bold tabular-nums text-ink"
      />
      <span className="font-mono text-sm font-bold text-muted">/{total}</span>
    </form>
  );
}

export type MateTrainerCopy = {
  badge: string;
  title: string;
  intro: string;
  matePhrase: string;
  modes: { id: MateTrainerMode; label: string }[];
  modeCopy: Partial<Record<MateTrainerMode, { title: string; body: string }>>;
};

export function MateTrainerView({
  trainer,
  copy,
}: {
  trainer: MateTrainer;
  copy: MateTrainerCopy;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);
  const playing = trainer.phase === "playing";
  const reviewing = trainer.phase === "review";
  const timed = trainer.timed;
  const modeInfo = copy.modeCopy[trainer.mode];
  const displayIndex = Math.min(trainer.index + 1, Math.max(trainer.total, 1));
  const hasSavedProgress =
    trainer.mode !== "storm" &&
    !trainer.pathComplete &&
    (trainer.resumeAt > 0 || trainer.savedPly > 0);
  const modeCount = copy.modes.length;
  const toPlay = `${trainer.solverColor === "b" ? "Black" : "White"} to play`;
  const boardGame = reviewing ? trainer.reviewGame : trainer.game;

  const inGameLayout = playing || reviewing || isFullscreen;
  const board = (
    <Board
      game={boardGame}
      onMove={trainer.onMove}
      flipped={
        reviewing
          ? trainer.reviewMiss?.fen.split(/\s+/)[1] === "b"
          : trainer.solverColor === "b"
      }
      playerColor={reviewing ? "both" : trainer.solverColor}
      lastMove={reviewing ? trainer.reviewLastMove : trainer.lastMove}
      positionKey={
        reviewing
          ? `review-${trainer.reviewIndex}`
          : (trainer.puzzle?.id ?? "empty")
      }
      disabled={
        reviewing
          ? trainer.reviewFeedback !== "none" || trainer.reviewBusy
          : (trainer.phase !== "playing" && trainer.phase !== "idle") ||
            trainer.feedback !== "none" ||
            trainer.busy
      }
      highlights={
        !reviewing && trainer.feedback === "wrong" && trainer.miss && !timed
          ? [trainer.miss.from, trainer.miss.to]
          : undefined
      }
      className="h-full w-full"
    />
  );

  const pauseSession = () => {
    const puzzleNum = Math.min(trainer.index + 1, Math.max(trainer.pathLength, 1));
    trainer.finish();
    if (trainer.timed) {
      toast.message("Storm ended", {
        description: `${trainer.score} mate${trainer.score === 1 ? "" : "s"} this run.`,
      });
      return;
    }
    toast.success("Progress saved", {
      description: `Paused at puzzle ${puzzleNum} of ${trainer.pathLength}.`,
    });
  };

  return (
    <div
      ref={stageRef}
      className={cn(
        "flex min-h-0 flex-col bg-canvas",
        inGameLayout
          ? BOARD_STAGE_FS
          : "min-h-[calc(100svh-var(--nav-h))] lg:h-[calc(100svh-var(--nav-h))] lg:max-h-[calc(100svh-var(--nav-h))] lg:overflow-hidden",
      )}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/lab">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Training Lab
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Badge tone="brand">{copy.badge}</Badge>
          <BoardToolbar />
          <BoardFullscreenButton
            active={isFullscreen}
            onToggle={toggleFullscreen}
            supported={fullscreenOk}
          />
        </div>
      </div>

      <div
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden px-3 pb-3 lg:flex-row",
          !inGameLayout && "max-lg:overflow-y-auto",
        )}
      >
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div
            className={cn(
              "flex min-h-0 min-w-0",
              inGameLayout
                ? "flex-1"
                : "aspect-square w-full lg:aspect-auto lg:flex-1",
            )}
          >
            <BoardStage
              footer={
                timed ? (
                  <div className="abc-coord-bar mt-2 w-full" aria-hidden>
                    <span
                      style={{
                        width:
                          (playing && trainer.clockStarted) ||
                          trainer.phase === "done" ||
                          reviewing
                            ? `${mateStormBarPercent(trainer.timeLeft)}%`
                            : "0%",
                      }}
                    />
                  </div>
                ) : trainer.total > 0 ? (
                  <div className="abc-coord-bar mt-2 w-full" aria-hidden>
                    <span
                      style={{ width: `${Math.min(100, (displayIndex / trainer.total) * 100)}%` }}
                    />
                  </div>
                ) : undefined
              }
            >
              {board}
            </BoardStage>
          </div>
          <p className="sr-only" aria-live="polite">
            {playing && trainer.feedback === "right"
              ? "Checkmate"
              : playing && trainer.puzzle
                ? `${trainer.solverColor === "b" ? "Black" : "White"} to ${copy.matePhrase}`
                : trainer.phase === "done"
                  ? `Score ${trainer.score}`
                  : copy.title}
          </p>
        </div>

        <aside
          className={cn(
            "space-y-3 overflow-y-auto lg:max-h-none lg:h-full lg:w-[18rem] lg:shrink-0",
            inGameLayout ? "max-h-[32%]" : "max-h-none shrink-0",
          )}
        >
          <Card>
            <CardBody className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="surface-row py-2">
                  <p className="text-eyebrow text-muted">{timed ? "Score" : "Puzzle"}</p>
                  {timed ? (
                    <p className="font-mono text-2xl font-semibold tabular">{trainer.score}</p>
                  ) : (
                    <PuzzleNumberField
                      value={displayIndex}
                      total={trainer.total || trainer.pathLength}
                      onGo={trainer.goToPuzzle}
                      disabled={!trainer.hydrated || trainer.phase === "done" || trainer.phase === "review"}
                    />
                  )}
                </div>
                <div className="surface-row py-2">
                  <p className="text-eyebrow text-muted">{timed ? "Time" : "Solved"}</p>
                  <p className="font-mono text-2xl font-semibold tabular">
                    {timed
                      ? formatMateClock(
                          trainer.clockStarted ||
                            trainer.phase === "done" ||
                            reviewing
                            ? trainer.timeLeft
                            : MATE_STORM_DURATION_MS,
                        )
                      : trainer.phase === "playing"
                        ? trainer.score
                        : Math.min(trainer.resumeAt, trainer.pathLength)}
                  </p>
                </div>
              </div>
              {timed && trainer.stormBest > 0 ? (
                <p className="text-center text-xs font-bold text-muted">
                  Best storm {trainer.stormBest}
                </p>
              ) : null}
              {playing && timed && trainer.streak > 0 ? (
                <p className="flex items-center justify-center gap-1 text-sm font-bold text-ink">
                  {trainer.streak >= 3 ? <Flame className="h-4 w-4 text-brand" aria-hidden /> : null}
                  Streak {trainer.streak}
                </p>
              ) : null}

              {trainer.phase === "done" ? (
                <Button type="button" size="lg" block onClick={trainer.start} disabled={!trainer.hydrated}>
                  {timed ? "Play again" : "Start over"}
                </Button>
              ) : reviewing ? (
                <Button type="button" variant="outline" block onClick={() => trainer.start()}>
                  Play again
                </Button>
              ) : playing ? (
                <Button type="button" variant="outline" block onClick={pauseSession}>
                  {timed ? "End storm" : "Save & exit"}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  block
                  onClick={() => (trainer.pathComplete ? trainer.restartPath() : trainer.start())}
                  disabled={!trainer.hydrated}
                >
                  {trainer.pathComplete ? "Start over" : trainer.resumeAt > 0 ? "Continue" : "Start"}
                </Button>
              )}

              {trainer.phase === "done" ? (
                <p className="text-center text-sm font-bold text-ink">
                  {timed
                    ? `${trainer.score} mate${trainer.score === 1 ? "" : "s"} this storm.`
                    : "You finished every mate in this set."}
                </p>
              ) : null}

              {reviewing && trainer.reviewMiss ? (
                <div className="space-y-2 rounded-control border border-danger/25 bg-danger-tint px-3 py-2 text-sm">
                  <p className="font-bold text-danger">
                    Failed {trainer.reviewIndex + 1} of {trainer.runMisses.length}
                  </p>
                  <p>
                    During the storm you played{" "}
                    <span className="font-mono font-bold">{trainer.reviewMiss.played}</span>.
                    Play the mate now.
                  </p>
                  {trainer.reviewFeedback === "wrong" ? (
                    <Button size="sm" className="w-full" onClick={trainer.retryReview}>
                      Try again
                    </Button>
                  ) : null}
                  {trainer.reviewFeedback === "right" ? (
                    <Button size="sm" className="w-full" onClick={trainer.continueReview}>
                      {trainer.reviewIndex >= trainer.runMisses.length - 1
                        ? "Done"
                        : "Next failed puzzle"}
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={trainer.reviewIndex <= 0}
                        onClick={() => trainer.setReviewIndex(trainer.reviewIndex - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden />
                        Prev
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={trainer.reviewIndex >= trainer.runMisses.length - 1}
                        onClick={() => trainer.setReviewIndex(trainer.reviewIndex + 1)}
                      >
                        Skip
                        <ChevronRight className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  )}
                </div>
              ) : null}
            </CardBody>
          </Card>

          {!playing && !reviewing ? (
            <Card>
              <CardBody className="space-y-2 text-sm leading-relaxed text-muted">
                <h1 className="text-lg font-semibold text-ink">{copy.title}</h1>
                <p>{copy.intro}</p>
                {modeInfo ? (
                  <>
                    <p className="font-semibold text-ink">{modeInfo.title}</p>
                    <p>{modeInfo.body}</p>
                  </>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {!playing && !reviewing && modeCount > 1 ? (
            <Card>
              <CardBody className="space-y-3">
                <div>
                  <p className="text-eyebrow text-muted">Set</p>
                  <div
                    className={cn(
                      "mt-1.5 grid gap-1 rounded-pill border border-ink/10 bg-surface/80 p-1",
                      modeCount === 3 ? "grid-cols-3" : "grid-cols-2",
                    )}
                  >
                    {copy.modes.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className={cn(
                          "rounded-pill px-2 py-1.5 text-xs font-bold",
                          trainer.mode === option.id ? "bg-brand text-ink" : "text-muted hover:text-ink",
                        )}
                        onClick={() => trainer.setMode(option.id)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
                {hasSavedProgress ? (
                  <p className="text-sm text-muted">
                    Saved at puzzle {Math.min(trainer.resumeAt + 1, trainer.pathLength)} of{" "}
                    {trainer.pathLength}
                    {trainer.savedPly > 0 ? ` · ply ${trainer.savedPly}` : ""}.
                  </p>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {trainer.practice && (playing || trainer.phase === "idle") ? (
            <Card>
              <CardBody className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!trainer.canGoPrev}
                    onClick={trainer.goReviewPrev}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                    Prev
                  </Button>
                  <PuzzleNumberField
                    value={displayIndex}
                    total={trainer.pathLength}
                    onGo={trainer.goToPuzzle}
                    disabled={!trainer.hydrated}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!trainer.canGoNextReview}
                    onClick={trainer.goReviewNext}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
                {playing ? (
                  <label className="flex cursor-pointer items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={trainer.jumpAhead}
                      onChange={(e) => trainer.setJumpAhead(e.target.checked)}
                    />
                    <span>
                      {trainer.jumpAhead ? "Turn off jump" : "Jump ahead"}
                      <span className="mt-0.5 block text-xs text-muted">
                        {trainer.jumpAhead
                          ? "Uncheck to tap Next after each mate."
                          : "Check to auto-advance after each mate."}
                      </span>
                    </span>
                  </label>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {playing ? (
            <Card>
              <CardBody className="space-y-3">
                <p className="text-center text-sm font-bold text-ink">
                  {trainer.feedback === "right" ? "Checkmate" : toPlay}
                </p>
                <div aria-live="polite" className="min-h-5 space-y-2">
                  {trainer.feedback === "right" && !trainer.jumpAhead ? (
                    <Button size="sm" className="w-full" onClick={trainer.continueAfterSolve}>
                      Next puzzle
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Button>
                  ) : null}
                  {trainer.feedback === "right" && trainer.jumpAhead ? (
                    <p className="flex items-center justify-center gap-1.5 text-sm font-bold text-success">
                      <Check className="h-4 w-4" aria-hidden />
                      Mate
                    </p>
                  ) : null}
                  {trainer.feedback === "wrong" && trainer.miss && !timed ? (
                    <div className="space-y-2 rounded-control border border-danger/25 bg-danger-tint px-3 py-2">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-danger">
                        <X className="h-4 w-4" aria-hidden />
                        {trainer.miss.missKind === "line"
                          ? `${trainer.miss.played} is not the first move`
                          : `${trainer.miss.played} is not mate`}
                      </p>
                      <p className="text-sm leading-relaxed">
                        {trainer.miss.missKind === "line" ? (
                          <>
                            Play{" "}
                            <span className="font-mono font-bold">{trainer.miss.correct}</span> first.
                          </>
                        ) : (
                          <>
                            One mating move is{" "}
                            <span className="font-mono font-bold">{trainer.miss.correct}</span>.
                          </>
                        )}
                      </p>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={trainer.retryCurrent}
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden />
                          Try again
                        </Button>
                        <Button size="sm" className="w-full" onClick={trainer.continueAfterMiss}>
                          Next
                        </Button>
                      </div>
                    </div>
                  ) : null}
                  {trainer.feedback === "wrong" && trainer.miss && timed ? (
                    <p className="text-center text-sm font-bold text-danger">
                      {trainer.miss.played} — next puzzle…
                    </p>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          ) : null}
        </aside>
      </div>
      <Confetti active={trainer.phase === "done" && trainer.score > 0} intensity="full" />
    </div>
  );
}
