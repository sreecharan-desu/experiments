"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Infinity as InfinityIcon, Keyboard } from "lucide-react";
import { CoordinatesBoard } from "@/components/lab/CoordinatesBoard";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import { ChessPiece } from "@/components/chess/ChessPiece";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { useCoordinateTrainer } from "@/hooks/useCoordinateTrainer";
import { useFitSquare } from "@/hooks/useFitSquare";
import { cn } from "@/lib/cn";
import {
  COORD_DURATION_MS,
  COORD_FILES,
  COORD_RANKS,
  elapsedBarPercent,
  formatCoordClock,
} from "@/lib/coordinates";

const FILE_RANK_KEYS = [...COORD_FILES, ...COORD_RANKS];

export default function CoordinatesPage() {
  const trainer = useCoordinateTrainer();
  const stageRef = useRef<HTMLDivElement>(null);
  const { ref: boardSlot, size } = useFitSquare();
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);
  const [useButtons, setUseButtons] = useState(true);
  const playing = trainer.phase === "playing";
  const timed = trainer.timeControl === "thirtySeconds";
  const settingsLocked = playing;

  useEffect(() => {
    setUseButtons(window.innerWidth < 980);
  }, []);

  return (
    <div
      ref={stageRef}
      className={cn(
        "flex min-h-0 flex-col bg-canvas",
        playing || isFullscreen ? BOARD_STAGE_FS : "min-h-[calc(100svh-var(--nav-h))]",
        trainer.wrong && "abc-coord-trainer-wrong",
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
          "grid min-h-0 flex-1 grid-cols-1 gap-3 px-3 pb-3 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_minmax(0,1fr)]",
          playing ? "overflow-hidden" : "overflow-y-auto lg:overflow-hidden",
        )}
      >
        <div className="lg:col-start-2 lg:row-start-1">
          <Card>
            <CardBody className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="surface-row py-2">
                  <p className="text-eyebrow text-muted">Score</p>
                  <p className="font-mono text-2xl font-semibold tabular">{trainer.score}</p>
                </div>
                <div className="surface-row py-2">
                  <p className="text-eyebrow text-muted">{timed ? "Time" : "Clock"}</p>
                  <p className="font-mono text-2xl font-semibold tabular">
                    {timed ? (
                      formatCoordClock(
                        trainer.clockStarted || trainer.phase === "done"
                          ? trainer.timeLeft
                          : COORD_DURATION_MS,
                      )
                    ) : (
                      <InfinityIcon className="mx-auto h-7 w-7" aria-label="Untimed" />
                    )}
                  </p>
                </div>
              </div>
              {trainer.best > 0 ? (
                <p className="text-center text-xs font-bold text-muted">Best on this board {trainer.best}</p>
              ) : null}

              {trainer.phase !== "playing" ? (
                <Button type="button" size="lg" block onClick={trainer.start}>
                  {trainer.phase === "done" ? "Play again" : "Start training"}
                </Button>
              ) : (
                <Button type="button" variant="outline" block onClick={trainer.finish}>
                  Stop
                </Button>
              )}

              {trainer.phase === "done" ? (
                <p className="text-center text-sm font-bold text-ink">
                  {trainer.score} square{trainer.score === 1 ? "" : "s"} in {timed ? "30 seconds" : "this run"}.
                </p>
              ) : null}
            </CardBody>
          </Card>
        </div>

        <div
          ref={boardSlot}
          className={cn(
            "flex min-w-0 flex-col items-center justify-center lg:col-start-1 lg:row-start-1 lg:row-span-2",
            playing ? "min-h-0" : "mx-auto w-full max-w-md lg:max-w-none",
          )}
        >
          <div
            className={cn("w-full", trainer.wrong && "abc-coord-trainer-wrong")}
            style={size > 160 ? { width: size, maxWidth: "100%" } : undefined}
          >
            <CoordinatesBoard
              orientation={trainer.orientation}
              showCoordinates={trainer.showCoordinates}
              showPieces={trainer.showPieces}
              current={trainer.current}
              next={trainer.next}
              mode={trainer.mode}
              playing={playing}
              wrong={trainer.wrong}
              onSquare={trainer.clickSquare}
            />
            {timed ? (
              <div className="abc-coord-bar mt-2" aria-hidden>
                <span
                  style={{
                    width:
                      (playing && trainer.clockStarted) || trainer.phase === "done"
                        ? `${elapsedBarPercent(trainer.timeLeft)}%`
                        : "0%",
                  }}
                />
              </div>
            ) : null}
            <p className="sr-only" aria-live="polite">
              {playing && trainer.mode === "findSquare" && trainer.current
                ? `Find ${trainer.current}`
                : playing && trainer.mode === "nameSquare" && trainer.current
                  ? `Name the highlighted square`
                  : trainer.phase === "done"
                    ? `Score ${trainer.score}`
                    : "Coordinates trainer"}
            </p>
          </div>
        </div>

        <aside className="flex w-full min-h-0 flex-col gap-3 lg:col-start-2 lg:row-start-2 lg:overflow-y-auto">
          {trainer.phase === "idle" ? (
            <Card>
              <CardBody className="space-y-2 text-sm leading-relaxed text-muted">
                <h1 className="text-lg font-semibold text-ink">Coordinates</h1>
                <p>
                  Lessons, puzzles, and analysis all talk in square names. This drill makes a1–h8 feel as
                  quick as looking at the board.
                </p>
                <p className="font-semibold text-ink">
                  {trainer.mode === "findSquare" ? "Find square" : "Name square"}
                </p>
                <p>
                  {trainer.mode === "findSquare"
                    ? "A name appears on the board. Click that square."
                    : "A square lights up. Type its name, or tap the file and rank buttons."}
                </p>
                <p>
                  {timed
                    ? "You have 30 seconds. Get as many as you can."
                    : "No clock. Keep going until you stop."}
                </p>
              </CardBody>
            </Card>
          ) : null}

          {!playing ? (
          <Card>
            <CardBody className="space-y-3">
              <fieldset disabled={settingsLocked} className="space-y-3 disabled:opacity-60">
                <div>
                  <p className="text-eyebrow text-muted">Mode</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-pill border border-ink/10 bg-surface/80 p-1">
                    <button
                      type="button"
                      className={cn(
                        "rounded-pill px-3 py-1.5 text-xs font-bold",
                        trainer.mode === "findSquare" ? "bg-brand text-ink" : "text-muted hover:text-ink",
                      )}
                      onClick={() => trainer.setMode("findSquare")}
                    >
                      Find square
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "rounded-pill px-3 py-1.5 text-xs font-bold",
                        trainer.mode === "nameSquare" ? "bg-brand text-ink" : "text-muted hover:text-ink",
                      )}
                      onClick={() => trainer.setMode("nameSquare")}
                    >
                      Name square
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-eyebrow text-muted">Clock</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-pill border border-ink/10 bg-surface/80 p-1">
                    <button
                      type="button"
                      className={cn(
                        "rounded-pill px-3 py-1.5 text-xs font-bold",
                        timed ? "bg-brand text-ink" : "text-muted hover:text-ink",
                      )}
                      onClick={() => trainer.setTimeControl("thirtySeconds")}
                    >
                      0:30
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "inline-flex items-center justify-center rounded-pill px-3 py-1.5 text-xs font-bold",
                        !timed ? "bg-brand text-ink" : "text-muted hover:text-ink",
                      )}
                      onClick={() => trainer.setTimeControl("untimed")}
                    >
                      <InfinityIcon className="h-4 w-4" aria-label="Untimed" />
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-eyebrow text-muted">Sit as</p>
                  <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-pill border border-ink/10 bg-surface/80 p-1">
                    {(
                      [
                        ["white", "White"],
                        ["random", "Random"],
                        ["black", "Black"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        title={label}
                        className={cn(
                          "flex items-center justify-center rounded-pill py-2",
                          trainer.colorChoice === value ? "bg-brand" : "hover:bg-canvas",
                        )}
                        onClick={() => trainer.setColorChoice(value)}
                      >
                        {value === "white" ? (
                          <ChessPiece type="k" color="w" className="h-8 w-8" />
                        ) : value === "black" ? (
                          <ChessPiece type="k" color="b" className="h-8 w-8" />
                        ) : (
                          <span className="flex -space-x-2">
                            <ChessPiece type="k" color="w" className="h-8 w-8" />
                            <ChessPiece type="k" color="b" className="h-8 w-8" />
                          </span>
                        )}
                        <span className="sr-only">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-ink">
                  Show coordinates
                  <input
                    type="checkbox"
                    className="accent-brand"
                    checked={trainer.showCoordinates}
                    onChange={(e) => trainer.setShowCoordinates(e.target.checked)}
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-ink">
                  Show pieces
                  <input
                    type="checkbox"
                    className="accent-brand"
                    checked={trainer.showPieces}
                    onChange={(e) => trainer.setShowPieces(e.target.checked)}
                  />
                </label>
              </fieldset>
            </CardBody>
          </Card>
          ) : null}

          {trainer.mode === "nameSquare" ? (
            <Card>
              <CardBody className="space-y-3">
                {useButtons ? (
                  <div className="grid grid-cols-8 gap-1">
                    {FILE_RANK_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!playing}
                        onClick={() => trainer.appendCoordChar(key)}
                        className="flex h-9 items-center justify-center rounded-control border border-ink/10 bg-surface text-sm font-semibold text-ink hover:bg-brand/40 disabled:opacity-40"
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                ) : (
                  <Input
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    maxLength={2}
                    value={trainer.typed}
                    label="Enter the square"
                    placeholder={playing ? "e4" : "Press Enter to start"}
                    onChange={(e) => trainer.typeCoord(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !playing) {
                        e.preventDefault();
                        trainer.start();
                      }
                    }}
                  />
                )}
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-ink"
                  onClick={() => setUseButtons((on) => !on)}
                >
                  <Keyboard className="h-3.5 w-3.5" aria-hidden />
                  {useButtons ? "Type instead" : "Use buttons instead"}
                </button>
              </CardBody>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
