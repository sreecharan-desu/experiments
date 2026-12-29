"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  Maximize2,
  Minimize2,
  PartyPopper,
  RotateCcw,
  X,
} from "lucide-react";
import Board from "@/components/chess/Board";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import { Container } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/apiClient";
import { cn } from "@/lib/cn";
import { findLesson, nextLessonId, type Lesson } from "@/lib/lessons/curriculum";
import { generateLesson } from "@/lib/lessons/generateLesson";
import { useLessonRunner } from "@/hooks/useLessonRunner";
import { useLessonDefender } from "@/hooks/useLessonDefender";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { Confetti } from "@/components/Confetti";
import { Skeleton } from "@/components/ui/Skeleton";

import { pickDefenderUci, uciInBoardRegion } from "@/lib/boardRegion";
import { readJumpAhead, writeJumpAhead } from "@/lib/jumpAhead";

const THEATRE_KEY = "abc-lesson-theatre";

function readTheatre() {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(THEATRE_KEY) !== "0";
}

export default function LessonClient() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [seed, setSeed] = useState(0);
  const found = findLesson(lessonId);

  if (!found) notFound();

  return (
    <LessonLoader
      key={`${lessonId}-${seed}`}
      template={found.lesson}
      moduleTitle={found.module.title}
      user={user}
      router={router}
      onNewPosition={() => setSeed((n) => n + 1)}
    />
  );
}

function LessonLoader({
  template,
  moduleTitle,
  user,
  router,
  onNewPosition,
}: {
  template: Lesson;
  moduleTitle: string;
  user: unknown;
  router: ReturnType<typeof useRouter>;
  onNewPosition: () => void;
}) {
  const [lesson, setLesson] = useState<Lesson | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ lesson: Lesson }>(`/api/lessons/generate?id=${template.id}`, { auth: false })
      .then((data) => {
        if (!cancelled) setLesson(data.lesson);
      })
      .catch(() => {
        if (!cancelled) setLesson(generateLesson(template));
      });
    return () => {
      cancelled = true;
    };
  }, [template]);

  if (!lesson) {
    return (
      <Container size="lg" className="pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/learn">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              All lessons
            </Link>
          </Button>
          <Badge>{moduleTitle}</Badge>
        </div>
        <p className="mb-4 text-sm text-muted">Dealing a new position…</p>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="mx-auto aspect-square w-full max-w-[min(100%,calc(100dvh-10rem))]" />
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </Container>
    );
  }

  return (
    <LessonRunner
      lesson={lesson}
      moduleTitle={moduleTitle}
      user={user}
      router={router}
      onNewPosition={onNewPosition}
    />
  );
}

function LessonRunner({
  lesson,
  moduleTitle,
  user,
  router,
  onNewPosition,
}: {
  lesson: Lesson;
  moduleTitle: string;
  user: unknown;
  router: ReturnType<typeof useRouter>;
  onNewPosition: () => void;
}) {
  const {
    step,
    stepIndex,
    stepCount,
    game,
    lastMove,
    outcome,
    attempts,
    showHint,
    completed,
    isLastStep,
    targetsLeft,
    onMove,
    playEngineUci,
    advance,
    restartStep,
    revealHint,
    hintOrigins,
  } = useLessonRunner(lesson);

  const engineSkill = step.kind === "goal" ? step.engineSkill ?? 0 : 0;
  const defender = useLessonDefender(engineSkill || 8, engineSkill > 0, lesson.boardSize ?? 8);
  const [autoNext, setAutoNext] = useState(true);
  const [enlarged, setEnlarged] = useState(true);
  const [engineBusy, setEngineBusy] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);
  const expanded = enlarged || isFullscreen;

  useEffect(() => {
    setAutoNext(readJumpAhead());
    setEnlarged(readTheatre());
  }, []);

  const saved = useRef(false);
  useEffect(() => {
    if (!completed || saved.current || !user) return;
    saved.current = true;
    void apiFetch("/api/lessons/progress", {
      method: "POST",
      body: JSON.stringify({ lessonId: lesson.id, mistakes: attempts }),
    }).catch(() => {
      // Progress is a convenience; never block the student on a failed save.
    });
  }, [completed, user, lesson.id, attempts]);

  const next = nextLessonId(lesson.id);
  const hint = "hint" in step ? step.hint : undefined;
  const canAdvance = step.kind === "explain" || outcome === "correct";
  const defending =
    step.kind === "goal" && step.goal === "checkmate" && game.turn() === "b" && outcome === "idle";

  const fenNow = game.fen();
  useEffect(() => {
    if (!defending || !defender.ready) {
      if (!defending) setEngineBusy(false);
      return;
    }
    let cancelled = false;
    setEngineBusy(true);
    defender
      .getMove(fenNow)
      .then((uci) => {
        if (cancelled) return;
        const boardSize = lesson.boardSize ?? 8;
        const safe =
          boardSize >= 8 || uciInBoardRegion(uci, boardSize)
            ? uci
            : pickDefenderUci(fenNow, boardSize);
        if (safe) playEngineUci(safe);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setEngineBusy(false);
      });
    return () => {
      cancelled = true;
      defender.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defending, fenNow, defender.ready]);

  useEffect(() => {
    if (!autoNext || !canAdvance || completed) return;
    if (step.kind === "explain") return;
    const id = window.setTimeout(() => advance(), 900);
    return () => window.clearTimeout(id);
  }, [autoNext, canAdvance, completed, step.kind, advance, stepIndex]);

  useEffect(() => {
    if (!autoNext || !completed || !next) return;
    const id = window.setTimeout(() => router.push(`/learn/${next}`), 1200);
    return () => window.clearTimeout(id);
  }, [autoNext, completed, next, router]);

  useEffect(() => {
    if (outcome !== "wrong" || step.kind !== "goal") return;
    const id = window.setTimeout(() => restartStep(), 1000);
    return () => window.clearTimeout(id);
  }, [outcome, step.kind, restartStep]);

  const toggleAuto = () => {
    const nextValue = !autoNext;
    setAutoNext(nextValue);
    writeJumpAhead(nextValue);
  };

  const setTheatre = (on: boolean) => {
    setEnlarged(on);
    window.localStorage.setItem(THEATRE_KEY, on ? "1" : "0");
  };

  const toggleExpanded = () => {
    if (isFullscreen) {
      void toggleFullscreen();
      return;
    }
    if (enlarged) {
      setTheatre(false);
      return;
    }
    if (fullscreenOk) {
      void toggleFullscreen();
      return;
    }
    setTheatre(true);
  };

  useEffect(() => {
    if (!enlarged) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setEnlarged(false);
      window.localStorage.setItem(THEATRE_KEY, "0");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enlarged]);

  const boardDisabled =
    step.kind === "explain" || outcome === "correct" || defending || engineBusy;

  const board = (
    <Board
      game={game}
      onMove={onMove}
      boardSize={lesson.boardSize}
      playerColor="w"
      lastMove={lastMove}
      disabled={boardDisabled}
      highlights={
        "highlights" in step && step.highlights
          ? (step.highlights as Parameters<typeof Board>[0]["highlights"])
          : undefined
      }
      previewFrom={showHint ? hintOrigins : undefined}
    />
  );

  const stepRail = (
    <div
      className="flex gap-1"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={stepCount}
      aria-valuenow={stepIndex + 1}
      aria-label={`Step ${stepIndex + 1} of ${stepCount}`}
    >
      {Array.from({ length: stepCount }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 flex-1 rounded-full border border-ink/20",
            i < stepIndex ? "bg-success" : i === stepIndex ? "bg-brand" : "bg-ink/10",
          )}
        />
      ))}
    </div>
  );

  const coach = (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-medium tracking-tight sm:text-2xl">{lesson.title}</h1>
        <p className="mt-1 text-xs uppercase tracking-wide text-muted">
          Step {stepIndex + 1} of {stepCount} · {lesson.boardSize}×{lesson.boardSize} board
        </p>
        <div className="mt-2">{stepRail}</div>
      </div>

      <Card elevation={outcome === "correct" ? "brand" : "raised"}>
        <CardBody className="space-y-3">
          <p className="text-sm leading-relaxed">{step.text}</p>

          {step.kind === "goal" && step.goal === "capture-all" && targetsLeft > 0 ? (
            <p className="text-eyebrow text-muted">
              {targetsLeft} {targetsLeft === 1 ? "piece" : "pieces"} left to capture
            </p>
          ) : null}

          {defending || engineBusy ? (
            <p className="text-sm text-muted">The defending king is moving…</p>
          ) : null}

          <div aria-live="polite">
            {outcome === "correct" ? (
              <p className="flex items-center gap-2 text-sm font-bold text-success">
                <Check className="h-4 w-4" aria-hidden />
                That&apos;s it.
              </p>
            ) : outcome === "wrong" ? (
              <p className="flex items-center gap-2 text-sm font-bold text-danger">
                <X className="h-4 w-4" aria-hidden />
                Not quite — try again.
              </p>
            ) : null}
          </div>

          {showHint && hint ? (
            <p className="rounded-control border border-ink/10 bg-brand-tint px-3 py-2 text-sm">
              {hint}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {hint && !showHint && outcome !== "correct" ? (
              <Button variant="outline" size="sm" onClick={revealHint}>
                <Lightbulb className="h-4 w-4" aria-hidden />
                Hint
              </Button>
            ) : null}

            {step.kind !== "explain" && outcome !== "correct" ? (
              <Button variant="ghost" size="sm" onClick={restartStep}>
                <RotateCcw className="h-4 w-4" aria-hidden />
                Reset
              </Button>
            ) : null}

            {canAdvance && !completed && (!autoNext || step.kind === "explain") ? (
              <Button size="sm" onClick={advance}>
                {isLastStep ? "Finish lesson" : "Next"}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            ) : null}
          </div>
        </CardBody>
      </Card>

      {completed ? (
        <Card elevation="lifted">
          <CardBody className="space-y-3">
            <p className="flex items-center gap-2 text-lg font-medium">
              <PartyPopper className="h-5 w-5 text-brand" aria-hidden />
              Lesson complete
            </p>
            <div className="flex flex-wrap gap-2">
              {next ? (
                <Button size="sm" onClick={() => router.push(`/learn/${next}`)}>
                  Next lesson
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={onNewPosition}>
                <RotateCcw className="h-4 w-4" aria-hidden />
                Try a new position
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/learn">Back to lessons</Link>
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );

  const chrome = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button asChild variant="ghost" size="sm">
        <Link href="/learn">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          All lessons
        </Link>
      </Button>
      <div className="flex items-center gap-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={autoNext} onChange={toggleAuto} />
          {autoNext ? "Turn off jump" : "Jump ahead"}
        </label>
        <Badge>{moduleTitle}</Badge>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={toggleExpanded}
          aria-label={expanded ? "Exit full screen" : "Full screen"}
        >
          {expanded ? (
            <>
              <Minimize2 className="h-4 w-4" aria-hidden />
              {isFullscreen ? "Exit" : "Minimize"}
            </>
          ) : (
            <>
              <Maximize2 className="h-4 w-4" aria-hidden />
              Full screen
            </>
          )}
        </Button>
      </div>
    </div>
  );

  const celebrate = <Confetti active={completed} intensity="full" />;

  return (
    <div
      ref={stageRef}
      className={cn("bg-canvas", BOARD_STAGE_FS, expanded && "fixed inset-0 z-[80] flex flex-col px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]")}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      {celebrate}
      {expanded ? (
        <>
        <div className="mx-auto w-full max-w-6xl shrink-0 py-2">{chrome}</div>
        <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 overflow-hidden lg:flex-row lg:items-stretch">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center">
          <div className="relative aspect-square w-full max-w-[min(100%,calc(100dvh-16rem))] lg:max-w-[min(100%,calc(100dvh-5.5rem))]">
              {board}
            </div>
            <BoardToolbar className="mt-2 w-full max-w-sm" />
          </div>
          <div className="max-h-[42%] shrink-0 overflow-y-auto pb-2 lg:max-h-none lg:w-[22rem] lg:overflow-y-auto">
            {coach}
          </div>
        </div>
        </>
      ) : (
        <Container size="lg" className="pb-12">
          <div className="py-4">{chrome}</div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-var(--nav-h)-8rem))]">
              <div className="relative aspect-square w-full">
                {board}
              </div>
              <BoardToolbar className="mt-2" />
            </div>
            {coach}
          </div>
        </Container>
      )}
    </div>
  );
}
