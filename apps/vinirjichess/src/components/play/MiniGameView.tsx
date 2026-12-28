"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Shuffle } from "lucide-react";
import Board from "@/components/chess/Board";
import { BoardStage } from "@/components/chess/BoardStage";
import GameOverDialog from "@/components/chess/GameOverDialog";
import PlayerBar, { getCapturedPieces } from "@/components/chess/PlayerBar";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import { Confetti } from "@/components/Confetti";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { UserAvatar } from "@/components/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useMiniGame } from "@/hooks/useMiniGame";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { cn } from "@/lib/cn";
import { viewerPhotoURL } from "@/lib/displayName";
import type { PlayLevel } from "@/lib/play/learningPath";
import {
  PAWN_RACE_LANES,
  pawnRaceOpponentLevel,
  pawnRaceStartFen,
  type PawnRaceLanes,
} from "@/lib/play/learningPath";
import { unlockAudio } from "@/lib/moveSound";

type ColorChoice = "white" | "black" | "random";

function SetupCell({
  selected,
  onClick,
  children,
  className,
  title,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={title}
      onClick={onClick}
      className={cn(
        "rounded-pill text-center transition-colors duration-150",
        selected ? "bg-brand text-ink" : "bg-brand/45 text-ink hover:bg-brand",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function MiniGameView({ level }: { level: PlayLevel }) {
  const baseMini = level.mini!;
  const isPawnRace = level.id === "pawn-race";

  const initialLanes = baseMini.viewport.files as PawnRaceLanes;
  const [pawnRaceLanes, setPawnRaceLanes] = useState<PawnRaceLanes>(
    PAWN_RACE_LANES.includes(initialLanes) ? initialLanes : 3,
  );

  const effectiveLevel = useMemo<PlayLevel>(() => {
    if (!isPawnRace) return level;

    return {
      ...level,
      level: pawnRaceOpponentLevel(pawnRaceLanes),
      mini: {
        ...baseMini,
        viewport: { files: pawnRaceLanes, ranks: 8 },
        startFen: pawnRaceStartFen(pawnRaceLanes),
        pieces: `${pawnRaceLanes} pawns vs ${pawnRaceLanes} pawns`,
      },
    };
  }, [baseMini, isPawnRace, level, pawnRaceLanes]);

  const mini = effectiveLevel.mini!;
  const { user, profile } = useAuth();
  const trainer = useMiniGame(effectiveLevel);
  const [colorChoice, setColorChoice] = useState<ColorChoice>("white");
  const [flipped, setFlipped] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);

  const previewGame = useMemo(() => new Chess(mini.startFen), [mini.startFen]);
  const lobby = !trainer.started;

  const youName = profile?.name || user?.displayName || "You";
  const youPhoto = viewerPhotoURL(user, profile);
  const seatedColor = colorChoice === "random" ? "white" : colorChoice;
  const boardGame = trainer.started ? trainer.game : previewGame;
  const boardFlipped = trainer.started ? flipped : seatedColor === "black";

  const topSide = boardFlipped ? "w" : "b";
  const bottomSide = boardFlipped ? "b" : "w";
  const captures = getCapturedPieces(boardGame.fen());

  const youAre = (side: "w" | "b") =>
    trainer.started
      ? side === trainer.playerColor
      : (side === "w" && seatedColor === "white") || (side === "b" && seatedColor === "black");

  const isSquareBoard = mini.viewport.files === mini.viewport.ranks;

  const boardProps = isSquareBoard
    ? { boardSize: mini.viewport.files as 4 | 6 | 8 }
    : {
        boardFiles: mini.viewport.files,
        boardRanks: mini.viewport.ranks,
        squareFrame: true as const,
      };

  const pickColor = () =>
    colorChoice === "random"
      ? Math.random() < 0.5
        ? "w"
        : "b"
      : colorChoice === "white"
        ? "w"
        : "b";

  const start = () => {
    unlockAudio();
    const color = pickColor();
    setFlipped(color === "b");
    trainer.start(color);
  };

  const rematch = () => {
    unlockAudio();
    setResultOpen(false);
    trainer.start(trainer.playerColor);
  };

  const resetToLobby = () => {
    setResultOpen(false);
    trainer.reset();
  };

  useEffect(() => {
    if (trainer.outcome) setResultOpen(true);
  }, [trainer.outcome]);

  const gameResult = trainer.outcome
    ? trainer.outcome.winner === "draw"
      ? ("draw" as const)
      : trainer.outcome.winner === "w"
        ? ("white" as const)
        : ("black" as const)
    : null;

  useEffect(() => {
    if (!lobby) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== " " && event.key !== "Spacebar") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const node = event.target as HTMLElement | null;
      if (node?.closest("input, textarea, select, [contenteditable=true]")) return;
      event.preventDefault();
      start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lobby, colorChoice]);

  const board = (
    <Board
      game={boardGame}
      onMove={trainer.onMove}
      flipped={boardFlipped}
      playerColor={trainer.started ? trainer.playerColor : "both"}
      lastMove={trainer.lastMove}
      disabled={lobby || trainer.busy || Boolean(trainer.outcome)}
      pawnOnly={mini.winRule === "pawn-race"}
      ignoreCheck={trainer.ignoreCheck}
      showCoordinates
      className="w-full"
      {...boardProps}
    />
  );

  // 4×8 / 5×8 use a full square 8×8 frame (inactive files dimmed) so the
  // outer board matches normal chess — same chrome as computer play.
  const boardArea = trainer.started ? (
    <BoardStage>{board}</BoardStage>
  ) : (
    <div className="flex aspect-square w-full min-w-0 items-center justify-center">
      <div className="flex h-full w-full items-stretch justify-center gap-1.5">
        <div className="min-h-0 min-w-0 flex-1">{board}</div>
      </div>
    </div>
  );

  return (
    <div
      ref={stageRef}
      className={cn(
        "flex min-h-0 flex-col bg-canvas",
        BOARD_STAGE_FS,
        "[&:fullscreen]:p-1 sm:[&:fullscreen]:p-2",
        lobby && "max-lg:!h-auto max-lg:!max-h-none max-lg:overflow-y-auto",
      )}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      {trainer.outcome?.won && resultOpen ? <Confetti active intensity="full" /> : null}

      <div
        className={cn(
          "mx-auto flex min-h-0 w-full flex-1 flex-col p-1 sm:p-2",
          trainer.started
            ? "overflow-hidden lg:flex-row lg:items-stretch lg:gap-4 lg:px-3 lg:py-2"
            : "gap-3 lg:h-full lg:flex-row lg:items-center lg:justify-center lg:gap-6 lg:overflow-hidden lg:px-5 lg:py-3",
        )}
      >
        <div
          className={cn(
            "mx-auto flex w-full max-w-full flex-col items-center",
            trainer.started
              ? "min-h-0 min-w-0 flex-1 overflow-hidden"
              : "abc-play-board shrink-0",
          )}
        >
          <PlayerBar
            compact
            name={youAre(topSide) ? youName : trainer.opponent.name}
            side={topSide}
            time={null}
            isActive={trainer.started && trainer.game.turn() === topSide && !trainer.outcome}
            capturedPieces={topSide === "w" ? captures.white : captures.black}
            materialDiff={topSide === "w" ? captures.whiteDiff : captures.blackDiff}
            photoURL={youAre(topSide) ? youPhoto : trainer.opponent.photoURL}
            showCaptures={mini.winRule !== "pawn-race"}
          />

          {boardArea}

          <PlayerBar
            compact
            name={youAre(bottomSide) ? youName : trainer.opponent.name}
            side={bottomSide}
            time={null}
            isActive={trainer.started && trainer.game.turn() === bottomSide && !trainer.outcome}
            capturedPieces={bottomSide === "w" ? captures.white : captures.black}
            materialDiff={bottomSide === "w" ? captures.whiteDiff : captures.blackDiff}
            photoURL={youAre(bottomSide) ? youPhoto : trainer.opponent.photoURL}
            showCaptures={mini.winRule !== "pawn-race"}
          />

          {lobby ? (
            <div className="flex h-8 shrink-0 items-center justify-end gap-1 lg:hidden">
              <BoardFullscreenButton
                icon
                active={isFullscreen}
                onToggle={toggleFullscreen}
                supported={fullscreenOk}
              />
            </div>
          ) : null}

          {trainer.started ? (
            <div className="grid h-[4.75rem] shrink-0 grid-rows-2 gap-1 px-0.5 pb-[max(0.2rem,env(safe-area-inset-bottom))] pt-0.5 lg:hidden">
              <div className="flex min-w-0 items-center justify-end gap-1">
                <BoardFullscreenButton
                  icon
                  active={isFullscreen}
                  onToggle={toggleFullscreen}
                  supported={fullscreenOk}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 px-1 text-[11px]"
                  onClick={() => setFlipped((f) => !f)}
                >
                  Flip
                </Button>
                <Button size="sm" variant="secondary" className="h-8 px-1 text-[11px]" onClick={rematch}>
                  Rematch
                </Button>
                <Button size="sm" variant="ghost" className="h-8 px-1 text-[11px]" onClick={resetToLobby}>
                  Menu
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "flex w-full flex-col gap-3",
            trainer.started
              ? "hidden lg:flex lg:h-full lg:min-h-0 lg:w-[min(100%,380px)] xl:w-[420px]"
              : "shrink-0 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:h-full lg:min-h-0 lg:w-[min(100%,380px)] lg:pb-0 xl:w-[420px]",
          )}
        >
          {trainer.started ? (
            <>
              <Card>
                <CardHeader
                  title={effectiveLevel.title}
                  action={
                    <Link href="/play" className="text-[13px] font-medium text-muted hover:text-ink">
                      Back
                    </Link>
                  }
                />
                <CardBody className="space-y-3 py-4">
                  <p className="text-sm text-muted">{effectiveLevel.objective}</p>
                  <p className="text-xs font-medium text-ink/80">{mini.pieces}</p>
                </CardBody>
              </Card>

              <Card>
                <CardBody className="grid grid-cols-2 gap-2">
                  {trainer.outcome ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="col-span-2 w-full"
                      onClick={() => setResultOpen(true)}
                    >
                      Show result
                    </Button>
                  ) : null}
                  <BoardFullscreenButton
                    active={isFullscreen}
                    onToggle={toggleFullscreen}
                    supported={fullscreenOk}
                    className="w-full"
                  />
                  <Button size="sm" variant="ghost" className="w-full" onClick={() => setFlipped((f) => !f)}>
                    Flip
                  </Button>
                  <Button size="sm" variant="secondary" className="w-full" onClick={rematch}>
                    Rematch
                  </Button>
                  <Button size="sm" variant="ghost" className="w-full" onClick={resetToLobby}>
                    New game
                  </Button>
                  <Link
                    href="/play"
                    className="col-span-2 inline-flex h-8 w-full items-center justify-center rounded-control border border-brand/40 bg-transparent text-xs font-medium text-ink hover:bg-brand-tint"
                  >
                    Exit
                  </Link>
                </CardBody>
              </Card>
            </>
          ) : (
            <Card className="flex flex-col overflow-hidden lg:min-h-0 lg:flex-1">
              <CardHeader
                className="border-brand/40 bg-brand/35"
                title={effectiveLevel.title}
                action={
                  <Link href="/play" className="text-[13px] font-medium text-muted hover:text-ink">
                    Back
                  </Link>
                }
              />
              <CardBody className="flex flex-col gap-3 sm:gap-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <p className="rounded-control border border-brand/40 bg-brand-tint px-3 py-2 text-sm text-ink">
                  {effectiveLevel.description}
                </p>

                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Board</p>
                  <div className="rounded-control border border-ink/10 bg-surface px-3 py-2.5">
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
                </div>

                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Opponent</p>
                  <div
                    className="flex w-full items-center gap-3 rounded-pill bg-brand px-3 py-3 text-ink"
                    title={`${trainer.opponent.name} · Level ${effectiveLevel.level}`}
                  >
                    <UserAvatar
                      name={trainer.opponent.name}
                      photoURL={trainer.opponent.photoURL}
                      size="sm"
                    />
                    <span className="min-w-0 text-left">
                      <span className="block font-sans text-[15px] font-medium leading-none tracking-tight sm:text-[17px]">
                        {trainer.opponent.name}
                      </span>
                      <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                        Level {effectiveLevel.level}
                      </span>
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Rules</p>
                  <div className="rounded-control border border-ink/10 bg-surface px-3 py-2.5 text-sm">
                    <p className="font-medium text-ink">{effectiveLevel.objective}</p>
                    <p className="mt-1 text-xs text-muted">{mini.pieces}</p>
                    {isPawnRace ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {PAWN_RACE_LANES.map((lanes) => (
                          <SetupCell
                            key={lanes}
                            selected={pawnRaceLanes === lanes}
                            onClick={() => setPawnRaceLanes(lanes)}
                            className="flex h-9 items-center justify-center px-3"
                            title={`${lanes}×8`}
                          >
                            <span className="font-mono text-[11px] font-bold">{lanes}×8</span>
                          </SetupCell>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Play as</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <SetupCell
                      selected={colorChoice === "white"}
                      onClick={() => setColorChoice("white")}
                      className="flex h-11 items-center justify-center gap-1.5 sm:h-12 sm:gap-2"
                    >
                      <span
                        className="h-5 w-5 rounded-full border border-ink/15 bg-[#f0d9b5] sm:h-6 sm:w-6"
                        aria-hidden
                      />
                      <span className="text-[11px] font-medium sm:text-xs">White</span>
                    </SetupCell>
                    <SetupCell
                      selected={colorChoice === "random"}
                      onClick={() => setColorChoice("random")}
                      className="flex h-11 items-center justify-center sm:h-12"
                      title="Random color"
                    >
                      <Shuffle className="h-5 w-5" aria-hidden />
                      <span className="sr-only">Random</span>
                    </SetupCell>
                    <SetupCell
                      selected={colorChoice === "black"}
                      onClick={() => setColorChoice("black")}
                      className="flex h-11 items-center justify-center gap-1.5 sm:h-12 sm:gap-2"
                    >
                      <span className="h-5 w-5 rounded-full bg-ink sm:h-6 sm:w-6" aria-hidden />
                      <span className="text-[11px] font-medium sm:text-xs">Black</span>
                    </SetupCell>
                  </div>
                </div>
              </CardBody>
              <CardFooter className="border-t border-ink/10 bg-canvas/95 px-3 py-3 backdrop-blur max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t-2 max-lg:border-brand max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] lg:mt-auto lg:bg-surface lg:px-4 lg:backdrop-blur-none">
                <Button block size="lg" className="h-12 text-[15px] sm:h-[54px] sm:text-[16.8px]" onClick={start}>
                  Start game
                  <kbd className="ml-2 hidden rounded-control border border-ink/15 bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted sm:inline">
                    Space
                  </kbd>
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>
      </div>

      {gameResult && trainer.outcome && resultOpen ? (
        <GameOverDialog
          result={gameResult}
          reason={trainer.outcome.reason}
          resultStyle="color"
          celebrate={trainer.outcome.won}
          onRematch={rematch}
          onNewGame={resetToLobby}
          onDismiss={() => setResultOpen(false)}
          showReviewBoard={false}
        />
      ) : null}
    </div>
  );
}
