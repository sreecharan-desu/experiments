"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { readJumpAhead, writeJumpAhead } from "@/lib/jumpAhead";
import { playMoveResultSound, playSound } from "@/lib/moveSound";
import {
  isMateTrainerMode,
  MATE_STORM_COMBO_BONUS_MS,
  MATE_STORM_COMBO_EVERY,
  MATE_STORM_DURATION_MS,
  MATE_STORM_PENALTY_MS,
  shuffleMatePuzzles,
  type MatePuzzle,
  type MateTrainerMode,
} from "@/lib/mates/mateInOne";
import { applyPlayerMatePly } from "@/lib/mates/playLine";
import {
  filterPuzzlesBySideToMove,
  sideToMoveFromFen,
} from "@/lib/puzzles/playable";
import { START_FEN } from "@/lib/setupPosition";
import {
  clampMateIndex,
  DEFAULT_MATE_TRAINER_PROGRESS,
  fenAtMatePly,
  furthestMateIndex,
  mateJumpToIndex,
  normalizeMateProgress,
  plyForMode,
  type MateTrainerProgress,
} from "@/lib/mates/trainerProgress";

export type MateTrainerPhase = "idle" | "playing" | "done" | "review";

export type MateTrainerConfig = {
  settingsKey: string;
  progressKey: string;
  defaultMode: MateTrainerMode;
  modes: MateTrainerMode[];
  learn: MatePuzzle[];
  mix?: MatePuzzle[];
  storm: MatePuzzle[];
};

export type MateMiss = {
  puzzleId: string;
  fen: string;
  solution: string[];
  played: string;
  correct: string;
  from: Square;
  to: Square;
  missKind: "line" | "mate";
};

const REPLY_MS = 320;
const STORM_MISS_MS = 550;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

function allowedMode(value: string, modes: MateTrainerMode[]): value is MateTrainerMode {
  return isMateTrainerMode(value) && modes.includes(value);
}

/** Side to move from a FEN — never from the live board, or the view flips after every ply. */
function solverFromFen(fen: string | undefined): "w" | "b" {
  if (!fen) return "w";
  return fen.split(/\s+/)[1] === "b" ? "b" : "w";
}

const FALLBACK_FEN = START_FEN;

export function useMateTrainer(config: MateTrainerConfig) {
  const mix = config.mix ?? config.learn;
  const [mode, setModeState] = useState<MateTrainerMode>(config.defaultMode);
  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<MateTrainerPhase>("idle");
  const [queue, setQueue] = useState<MatePuzzle[]>([]);
  const [index, setIndex] = useState(0);
  const [ply, setPly] = useState(0);
  const [fen, setFen] = useState(config.learn[0]?.fen ?? config.storm[0]?.fen ?? "");
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [feedback, setFeedback] = useState<"none" | "right" | "wrong">("none");
  const [busy, setBusy] = useState(false);
  const [miss, setMiss] = useState<MateMiss | null>(null);
  const [runMisses, setRunMisses] = useState<MateMiss[]>([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewFen, setReviewFen] = useState("");
  const [reviewPly, setReviewPly] = useState(0);
  const [reviewFeedback, setReviewFeedback] = useState<"none" | "right" | "wrong">("none");
  const [reviewLastMove, setReviewLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const deadline = useRef<number | null>(null);
  const frozenTime = useRef<number | null>(null);
  const timeLeftRef = useRef(MATE_STORM_DURATION_MS);
  const [timeLeft, setTimeLeft] = useState(MATE_STORM_DURATION_MS);
  timeLeftRef.current = timeLeft;
  const [clockStarted, setClockStarted] = useState(false);
  const [progress, setProgress] = useState<MateTrainerProgress>(DEFAULT_MATE_TRAINER_PROGRESS);
  const [jumpAhead, setJumpAheadState] = useState(true);

  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const indexRef = useRef(0);
  const plyRef = useRef(0);
  const queueRef = useRef<MatePuzzle[]>([]);
  const modeRef = useRef<MateTrainerMode>(config.defaultMode);
  const progressRef = useRef<MateTrainerProgress>(DEFAULT_MATE_TRAINER_PROGRESS);
  const replyTimer = useRef<number | null>(null);
  const runMissesRef = useRef<MateMiss[]>([]);
  const configRef = useRef(config);
  configRef.current = config;
  const phaseRef = useRef<MateTrainerPhase>("idle");
  phaseRef.current = phase;
  const stormPool = useRef(config.storm);
  stormPool.current = config.storm;
  const stormSideRef = useRef<"w" | "b" | null>(null);

  const buildStormQueue = useCallback(() => {
    const pool = stormPool.current;
    const shuffled = shuffleMatePuzzles(pool);
    const side = stormSideRef.current ?? sideToMoveFromFen(shuffled[0]?.fen ?? START_FEN);
    stormSideRef.current = side;
    const matching = filterPuzzlesBySideToMove(shuffled, side);
    return shuffleMatePuzzles(matching.length > 0 ? matching : shuffled);
  }, []);

  const path = mode === "learn" || mode === "mix" ? (mode === "learn" ? config.learn : mix) : queue;
  const puzzle = path[index];
  const total = path.length;
  const timed = mode === "storm";
  const practice = mode === "learn" || mode === "mix";

  const loaded = useMemo(() => {
    if (!fen) return { chess: new Chess(FALLBACK_FEN), ok: false };
    try {
      return { chess: new Chess(fen), ok: true };
    } catch {
      return { chess: new Chess(FALLBACK_FEN), ok: false };
    }
  }, [fen]);
  const game = loaded.chess;
  const solverColor = solverFromFen(puzzle?.fen);

  const clearReply = useCallback(() => {
    if (replyTimer.current !== null) {
      window.clearTimeout(replyTimer.current);
      replyTimer.current = null;
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    const { settingsKey, progressKey, modes, defaultMode } = configRef.current;
    const storedMode = readJson<{ mode?: string }>(settingsKey, {});
    const storedProgress = normalizeMateProgress(readJson(progressKey, DEFAULT_MATE_TRAINER_PROGRESS));
    const hash = window.location.hash.replace("#", "");
    const stored = storedMode.mode;
    const nextMode: MateTrainerMode = allowedMode(hash, modes)
      ? hash
      : stored && allowedMode(stored, modes)
        ? stored
        : defaultMode;
    setModeState(nextMode);
    modeRef.current = nextMode;
    setProgress(storedProgress);
    progressRef.current = storedProgress;
    setJumpAheadState(readJumpAhead());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(configRef.current.settingsKey, JSON.stringify({ mode }));
    const url = new URL(window.location.href);
    url.hash = mode;
    window.history.replaceState(null, "", url);
  }, [hydrated, mode]);

  useEffect(() => () => clearReply(), [clearReply]);

  const persistProgress = useCallback((next: MateTrainerProgress) => {
    progressRef.current = next;
    setProgress(next);
    window.localStorage.setItem(configRef.current.progressKey, JSON.stringify(next));
  }, []);

  const progressKeyForMode = useCallback((m: MateTrainerMode) => {
    if (m === "learn") return "learnIndex" as const;
    if (m === "mix") return "mixIndex" as const;
    return null;
  }, []);

  const plyKeyForMode = useCallback((m: MateTrainerMode) => {
    if (m === "learn") return "learnPly" as const;
    if (m === "mix") return "mixPly" as const;
    return null;
  }, []);

  const pauseClock = useCallback(() => {
    if (deadline.current === null) return;
    frozenTime.current = Math.max(0, deadline.current - Date.now());
    deadline.current = null;
    setTimeLeft(frozenTime.current);
  }, []);

  const resumeClock = useCallback(() => {
    if (frozenTime.current === null) return;
    deadline.current = Date.now() + frozenTime.current;
    frozenTime.current = null;
  }, []);

  const startStormClock = useCallback(() => {
    if (!timed || deadline.current !== null) return;
    const ms = frozenTime.current ?? timeLeftRef.current;
    frozenTime.current = null;
    deadline.current = Date.now() + ms;
    setTimeLeft(ms);
    setClockStarted(true);
  }, [timed]);

  const showPuzzleAt = useCallback(
    (list: MatePuzzle[], at: number, startPly = 0, persistCursor = false) => {
      const target = list[at];
      clearReply();
      indexRef.current = at;
      queueRef.current = list;
      setQueue(list);
      setIndex(at);
      setFeedback("none");
      setMiss(null);
      if (!target) {
        plyRef.current = 0;
        setPly(0);
        setFen("");
        setLastMove(null);
        return false;
      }
      const restored = fenAtMatePly(target, startPly);
      plyRef.current = restored.ply;
      setPly(restored.ply);
      setFen(restored.fen);
      setLastMove(restored.lastMove);
      if (persistCursor && practice) {
        const modeNow = modeRef.current;
        const indexKey = progressKeyForMode(modeNow);
        const plyKey = plyKeyForMode(modeNow);
        if (indexKey && plyKey) {
          persistProgress({
            ...progressRef.current,
            [indexKey]: at,
            [plyKey]: restored.ply,
          });
        }
      }
      return true;
    },
    [clearReply, persistProgress, plyKeyForMode, practice, progressKeyForMode],
  );

  const finish = useCallback(
    (complete = false) => {
      clearReply();
      deadline.current = null;
      frozenTime.current = null;
      if (modeRef.current === "storm") {
        const nextBest = Math.max(progressRef.current.stormBest, scoreRef.current);
        persistProgress({ ...progressRef.current, stormBest: nextBest });
        setPhase(runMissesRef.current.length ? "review" : "done");
        setReviewIndex(0);
        return;
      }
      if (!complete && phaseRef.current === "playing") {
        const modeNow = modeRef.current;
        const indexKey = progressKeyForMode(modeNow);
        const plyKey = plyKeyForMode(modeNow);
        if (indexKey && plyKey) {
          persistProgress({
            ...progressRef.current,
            [indexKey]: indexRef.current,
            [plyKey]: plyRef.current,
          });
        }
      }
      setFeedback("none");
      setMiss(null);
      setPhase(complete ? "done" : "idle");
    },
    [clearReply, persistProgress, plyKeyForMode, progressKeyForMode],
  );

  useEffect(() => {
    if (phase !== "playing" || !timed || !clockStarted) return;
    const id = window.setInterval(() => {
      if (deadline.current === null) return;
      const remaining = deadline.current - Date.now();
      setTimeLeft(Math.max(0, remaining));
      if (remaining <= 0) finish();
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, timed, clockStarted, finish]);

  const pathFor = useCallback((next: MateTrainerMode) => {
    const c = configRef.current;
    return next === "learn" ? c.learn : (c.mix ?? c.learn);
  }, []);

  const beginPlaying = useCallback(() => {
    if (phaseRef.current !== "idle" && phaseRef.current !== "done") return;
    scoreRef.current = 0;
    streakRef.current = 0;
    runMissesRef.current = [];
    setRunMisses([]);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFeedback("none");
    setMiss(null);
    frozenTime.current = null;
    deadline.current = null;
    setClockStarted(false);

    if (modeRef.current === "storm") {
      stormSideRef.current = null;
      const list = buildStormQueue();
      setTimeLeft(MATE_STORM_DURATION_MS);
      showPuzzleAt(list, 0);
      phaseRef.current = "playing";
      setPhase("playing");
      playSound("start");
      return;
    }

    const list = pathFor(modeRef.current);
    const modeNow = modeRef.current;
    const indexKey = progressKeyForMode(modeNow)!;
    const plyKey = plyKeyForMode(modeNow)!;
    const saved = progressRef.current[indexKey];
    const savedPly = progressRef.current[plyKey];
    const at = clampMateIndex(saved, list.length);
    if (at >= list.length) {
      persistProgress({ ...progressRef.current, [indexKey]: 0, [plyKey]: 0 });
      showPuzzleAt(list, 0, 0, true);
    } else {
      showPuzzleAt(list, at, savedPly, true);
    }
    phaseRef.current = "playing";
    setPhase("playing");
    playSound("start");
  }, [buildStormQueue, pathFor, persistProgress, plyKeyForMode, progressKeyForMode, showPuzzleAt]);

  useEffect(() => {
    if (!hydrated || phase !== "idle") return;
    if (mode === "storm") {
      stormSideRef.current = null;
      const list = buildStormQueue();
      showPuzzleAt(list, 0);
      return;
    }
    const list = pathFor(mode);
    const furthest = furthestMateIndex(progressRef.current, mode);
    const savedPly = plyForMode(progressRef.current, mode);
    const at = clampMateIndex(furthest, list.length);
    showPuzzleAt(list, at >= list.length ? 0 : at, at >= list.length ? 0 : savedPly);
  }, [buildStormQueue, hydrated, mode, pathFor, phase, showPuzzleAt]);

  const start = useCallback(() => {
    beginPlaying();
  }, [beginPlaying]);

  const restartPath = useCallback(() => {
    const modeNow = modeRef.current;
    if (modeNow === "learn") {
      persistProgress({ ...progressRef.current, learnIndex: 0, learnPly: 0, learnFurthest: 0 });
    }
    if (modeNow === "mix") {
      persistProgress({ ...progressRef.current, mixIndex: 0, mixPly: 0, mixFurthest: 0 });
    }
    start();
  }, [persistProgress, start]);

  const goNext = useCallback(
    (fromIndex: number, solved: boolean) => {
      const list = queueRef.current;
      const modeNow = modeRef.current;
      if (modeNow !== "storm") {
        const indexKey = progressKeyForMode(modeNow)!;
        const plyKey = plyKeyForMode(modeNow)!;
        const nextIndex = Math.min(list.length, fromIndex + 1);
        const furthestKey = modeNow === "learn" ? "learnFurthest" : "mixFurthest";
        persistProgress({
          ...progressRef.current,
          [indexKey]: nextIndex,
          [furthestKey]: Math.max(furthestMateIndex(progressRef.current, modeNow), nextIndex),
          [plyKey]: 0,
        });
        if (nextIndex >= list.length) {
          finish(true);
          return;
        }
        showPuzzleAt(list, nextIndex, 0, true);
        return;
      }

      if (!solved) {
        streakRef.current = 0;
        setStreak(0);
      }
      let nextIndex = fromIndex + 1;
      let nextList = list;
      if (nextIndex >= list.length) {
        nextList = buildStormQueue();
        nextIndex = 0;
      }
      showPuzzleAt(nextList, nextIndex);
      resumeClock();
    },
    [buildStormQueue, finish, persistProgress, plyKeyForMode, progressKeyForMode, resumeClock, showPuzzleAt],
  );

  const continueAfterSolve = useCallback(() => {
    if (feedback !== "right") return;
    goNext(indexRef.current, true);
  }, [feedback, goNext]);

  const continueAfterMiss = useCallback(() => {
    if (feedback !== "wrong") return;
    goNext(indexRef.current, false);
  }, [feedback, goNext]);

  const retryCurrent = useCallback(() => {
    const current = queueRef.current[indexRef.current];
    if (!current || feedback !== "wrong" || timed) return;
    clearReply();
    const restored = fenAtMatePly(current, plyRef.current);
    plyRef.current = restored.ply;
    setPly(restored.ply);
    setFen(restored.fen);
    setLastMove(restored.lastMove);
    setFeedback("none");
    setMiss(null);
  }, [clearReply, feedback, timed]);

  const goToPuzzle = useCallback(
    (raw: string | number) => {
      const modeNow = modeRef.current;
      if (modeNow === "storm") return;
      const list = phase === "playing" && queueRef.current.length > 0 ? queueRef.current : pathFor(modeNow);
      const at = mateJumpToIndex(raw, list.length);
      if (at === null) return;
      showPuzzleAt(list, at, 0, true);
    },
    [pathFor, phase, showPuzzleAt],
  );

  const goReviewPrev = useCallback(() => {
    if (timed || index <= 0) return;
    goToPuzzle(index);
  }, [goToPuzzle, index, timed]);

  const goReviewNext = useCallback(() => {
    if (timed) return;
    const list = queueRef.current.length > 0 ? queueRef.current : pathFor(modeRef.current);
    if (index >= list.length - 1) return;
    goToPuzzle(index + 2);
  }, [goToPuzzle, index, pathFor, timed]);

  const setJumpAhead = useCallback((on: boolean) => {
    setJumpAheadState(on);
    writeJumpAhead(on);
  }, []);

  useEffect(() => {
    if (phase !== "playing" || feedback !== "right") return;
    if (!timed && !jumpAhead) return;
    const id = window.setTimeout(
      () => goNext(indexRef.current, true),
      timed ? STORM_MISS_MS : 700,
    );
    return () => window.clearTimeout(id);
  }, [phase, feedback, goNext, jumpAhead, timed]);

  useEffect(() => {
    if (phase !== "playing" || feedback !== "wrong" || !timed) return;
    const id = window.setTimeout(() => goNext(indexRef.current, false), STORM_MISS_MS);
    return () => window.clearTimeout(id);
  }, [phase, feedback, goNext, timed]);

  const onMove = useCallback(
    ({ from, to, promotion }: { from: Square; to: Square; promotion?: string }) => {
      if (phase === "review") {
        const current = runMissesRef.current[reviewIndex];
        if (!current || reviewFeedback !== "none" || reviewBusy) return false;
        const result = applyPlayerMatePly({
          fen: reviewFen || current.fen,
          solution: current.solution,
          ply: reviewPly,
          from,
          to,
          promotion,
        });
        if (result.kind === "illegal") {
          playSound("illegal");
          return false;
        }
        if (result.kind === "wrong") {
          playSound("illegal");
          setReviewFeedback("wrong");
          setReviewLastMove({ from: result.from, to: result.to });
          return true;
        }
        if (result.kind === "partial") {
          playMoveResultSound(
            { san: result.playerSan, captured: result.playerSan.includes("x") ? "x" : undefined },
            { check: result.playerSan.includes("+"), gameOver: false },
          );
          setReviewFen(result.playerFen);
          setReviewLastMove(result.playerLast);
          setReviewPly(result.nextPly);
          setReviewBusy(true);
          window.setTimeout(() => {
            setReviewFen(result.replyFen);
            setReviewLastMove(result.replyLast);
            setReviewBusy(false);
          }, REPLY_MS);
          return true;
        }
        playMoveResultSound(
          { san: result.san, promotion: result.promotion, captured: result.san.includes("x") ? "x" : undefined },
          { check: true, gameOver: true },
        );
        setReviewFen(result.fen);
        setReviewLastMove(result.lastMove);
        setReviewFeedback("right");
        return true;
      }

      if (phase === "idle") beginPlaying();
      if (phaseRef.current !== "playing" || feedback !== "none" || busy) return false;
      if (timed) startStormClock();
      const current = queueRef.current[indexRef.current];
      if (!current) return false;

      const result = applyPlayerMatePly({
        fen,
        solution: current.solution,
        ply: plyRef.current,
        from,
        to,
        promotion,
      });

      if (result.kind === "illegal") {
        playSound("illegal");
        return false;
      }

      if (result.kind === "wrong") {
        playSound("illegal");
        if (timed) {
          if (deadline.current !== null) deadline.current -= MATE_STORM_PENALTY_MS;
          else if (frozenTime.current !== null) {
            frozenTime.current = Math.max(0, frozenTime.current - MATE_STORM_PENALTY_MS);
          }
          setTimeLeft((ms) => Math.max(0, ms - MATE_STORM_PENALTY_MS));
        } else {
          pauseClock();
        }
        setLastMove({ from: result.from, to: result.to });
        setFeedback("wrong");
        const missEntry: MateMiss = {
          puzzleId: current.id,
          fen: current.fen,
          solution: current.solution,
          played: result.playedSan,
          correct: result.expectedSan,
          from: result.from,
          to: result.to,
          missKind: result.missKind,
        };
        setMiss(missEntry);
        if (timed) {
          runMissesRef.current = [...runMissesRef.current, missEntry];
          setRunMisses(runMissesRef.current);
        }
        return true;
      }

      if (result.kind === "partial") {
        playMoveResultSound(
          {
            san: result.playerSan,
            captured: result.playerSan.includes("x") ? "x" : undefined,
          },
          {
            check: result.playerSan.includes("+") || result.playerSan.includes("#"),
            gameOver: false,
          },
        );
        setFen(result.playerFen);
        setLastMove(result.playerLast);
        setBusy(true);
        plyRef.current = result.nextPly;
        setPly(result.nextPly);
        if (practice) {
          const modeNow = modeRef.current;
          const indexKey = progressKeyForMode(modeNow);
          const plyKey = plyKeyForMode(modeNow);
          if (indexKey && plyKey) {
            persistProgress({
              ...progressRef.current,
              [indexKey]: indexRef.current,
              [plyKey]: result.nextPly,
            });
          }
        }
        replyTimer.current = window.setTimeout(() => {
          replyTimer.current = null;
          setFen(result.replyFen);
          setLastMove(result.replyLast);
          setBusy(false);
          playMoveResultSound(
            {
              san: result.replySan,
              captured: result.replySan.includes("x") ? "x" : undefined,
            },
            {
              check: result.replySan.includes("+") || result.replySan.includes("#"),
              gameOver: false,
            },
          );
        }, REPLY_MS);
        return true;
      }

      playMoveResultSound(
        { san: result.san, promotion: result.promotion, captured: result.san.includes("x") ? "x" : undefined },
        { check: true, gameOver: true },
      );
      setFen(result.fen);
      setLastMove(result.lastMove);
      setFeedback("right");
      const nextScore = scoreRef.current + 1;
      const nextStreak = streakRef.current + 1;
      scoreRef.current = nextScore;
      streakRef.current = nextStreak;
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak((best) => Math.max(best, nextStreak));
      if (timed && nextStreak > 0 && nextStreak % MATE_STORM_COMBO_EVERY === 0 && deadline.current !== null) {
        deadline.current += MATE_STORM_COMBO_BONUS_MS;
        setTimeLeft((ms) => ms + MATE_STORM_COMBO_BONUS_MS);
      }
      return true;
    },
    [
      busy,
      phase,
      feedback,
      fen,
      timed,
      pauseClock,
      practice,
      persistProgress,
      plyKeyForMode,
      progressKeyForMode,
      reviewIndex,
      reviewFen,
      reviewPly,
      reviewFeedback,
      reviewBusy,
      beginPlaying,
      startStormClock,
    ],
  );

  const setMode = useCallback(
    (next: MateTrainerMode) => {
      if (phase === "playing") return;
      if (!configRef.current.modes.includes(next)) return;
      modeRef.current = next;
      setModeState(next);
      setPhase("idle");
      setFeedback("none");
      setMiss(null);
      setScore(0);
      setStreak(0);
      setRunMisses([]);
      runMissesRef.current = [];
    },
    [phase],
  );

  const modeForProgress = mode === "mix" ? "mix" : mode === "learn" ? "learn" : "learn";
  const savedIndex =
    mode === "learn" ? progress.learnIndex : mode === "mix" ? progress.mixIndex : 0;
  const savedPly =
    mode === "learn" ? progress.learnPly : mode === "mix" ? progress.mixPly : 0;
  const pathLength =
    mode === "storm" ? stormPool.current.length : pathFor(mode).length;
  const resumeAt = clampMateIndex(savedIndex, pathLength);
  const pathComplete = mode !== "storm" && resumeAt >= pathLength && pathLength > 0;
  const furthest = mode === "storm" ? 0 : furthestMateIndex(progress, modeForProgress as "learn" | "mix");
  const canGoPrev = practice && index > 0;
  const canGoNextReview = practice && index < pathLength - 1;

  const reviewMiss = runMisses[reviewIndex] ?? null;

  useEffect(() => {
    if (!reviewMiss) return;
    setReviewFen(reviewMiss.fen);
    setReviewPly(0);
    setReviewFeedback("none");
    setReviewLastMove(null);
    setReviewBusy(false);
  }, [reviewMiss]);

  const retryReview = useCallback(() => {
    const current = runMissesRef.current[reviewIndex];
    if (!current || reviewFeedback !== "wrong") return;
    setReviewFen(current.fen);
    setReviewPly(0);
    setReviewFeedback("none");
    setReviewLastMove(null);
    setReviewBusy(false);
  }, [reviewFeedback, reviewIndex]);

  const continueReview = useCallback(() => {
    if (reviewIndex >= runMissesRef.current.length - 1) {
      setPhase("done");
      return;
    }
    setReviewIndex((n) => n + 1);
  }, [reviewIndex]);

  const finishReview = useCallback(() => {
    setPhase("done");
  }, []);

  const reviewGame = useMemo(() => {
    const source = reviewFen || reviewMiss?.fen;
    if (!source) return new Chess(FALLBACK_FEN);
    try {
      return new Chess(source);
    } catch {
      return new Chess(FALLBACK_FEN);
    }
  }, [reviewFen, reviewMiss]);

  return {
    mode,
    setMode,
    modes: configRef.current.modes,
    hydrated,
    phase,
    timed,
    practice,
    game,
    puzzle,
    index,
    ply,
    total,
    lastMove,
    feedback,
    busy,
    miss,
    runMisses,
    reviewMiss,
    reviewGame,
    reviewIndex,
    setReviewIndex,
    reviewFeedback,
    reviewBusy,
    reviewLastMove,
    retryReview,
    continueReview,
    finishReview,
    score,
    streak,
    bestStreak,
    timeLeft,
    clockStarted,
    stormBest: progress.stormBest,
    resumeAt,
    savedPly,
    pathComplete,
    pathLength,
    furthest,
    canGoPrev,
    canGoNextReview,
    jumpAhead,
    setJumpAhead,
    solverColor,
    onMove,
    start,
    restartPath,
    finish,
    continueAfterSolve,
    continueAfterMiss,
    retryCurrent,
    goToPuzzle,
    goReviewPrev,
    goReviewNext,
  };
}

export type MateTrainer = ReturnType<typeof useMateTrainer>;
