"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { useAuth } from "../context/AuthContext";
import { apiFetch, errorMessage } from "../lib/apiClient";
import { readJumpAhead, writeJumpAhead } from "../lib/jumpAhead";
import { playMoveResultSound, playSound } from "../lib/moveSound";
import { PUZZLE_MODES, type PuzzleMode } from "../server/types/Puzzle";
import {
  filterPuzzlesBySideToMove,
  hintFromThemes,
  isTimedPuzzleStorm,
  puzzleIsPlayable,
  puzzlePositionIsOver,
  sanFromUci,
  sideToMoveFromFen,
  uciParts,
} from "../lib/puzzles/playable";
import { shuffleMatePuzzles } from "../lib/mates/mateInOne";
import { playUserMove } from "../lib/promotion";
import { START_FEN } from "../lib/setupPosition";

interface ClientPuzzle {
  puzzleId: string;
  fen: string;
  /** Before opponent setup move — paired with `opening` for Lichess-style intro. */
  initialFen?: string;
  opening?: string;
  solution: string[];
  rating: number;
  themes: string[];
}

const OPENING_INTRO_MS = 320;

export type RunMiss = {
  puzzleId: string;
  fen: string;
  solution: string[];
  played: string;
  correct: string;
  hint: string | null;
  from: Square;
  to: Square;
};

export type RunPhase = "loading" | "ready" | "running" | "finished" | "review" | "error";

interface Result {
  puzzleId: string;
  solved: boolean;
}

const FALLBACK_FEN = START_FEN;
const STORM_MISS_MS = 550;

/**
 * Drives a timed puzzle run. The clock, streak and scoring live here; the
 * server re-scores the run afterwards so the rating cannot be faked.
 */
export function usePuzzleRun(mode: PuzzleMode) {
  const config = PUZZLE_MODES[mode];
  const isStorm = isTimedPuzzleStorm(mode);
  const { user, loading: authLoading } = useAuth();
  const [loadId, setLoadId] = useState(0);

  const [phase, setPhase] = useState<RunPhase>("loading");
  const [error, setError] = useState("");
  const [puzzles, setPuzzles] = useState<ClientPuzzle[]>([]);
  const [index, setIndex] = useState(0);
  const [moveIndex, setMoveIndex] = useState(0);
  const [fen, setFen] = useState("");
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [feedback, setFeedback] = useState<"none" | "right" | "wrong">("none");
  const [miss, setMiss] = useState<RunMiss | null>(null);
  const [runMisses, setRunMisses] = useState<RunMiss[]>([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewFen, setReviewFen] = useState("");
  const [reviewPly, setReviewPly] = useState(0);
  const [reviewFeedback, setReviewFeedback] = useState<"none" | "right" | "wrong">("none");
  const [reviewLastMove, setReviewLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const deadline = useRef<number | null>(null);
  const frozenTime = useRef<number | null>(null);
  const timeLeftRef = useRef(config.durationMs);
  const [timeLeft, setTimeLeft] = useState(config.durationMs);
  timeLeftRef.current = timeLeft;
  /** When true, auto-advance after each solved puzzle (inverse of manual confirm). */
  const [jumpAhead, setJumpAheadState] = useState(true);
  /** True while the opponent's setup move is animating onto the board. */
  const [introPending, setIntroPending] = useState(false);
  const [clockStarted, setClockStarted] = useState(false);
  const [summary, setSummary] = useState<{
    solved: number;
    missed: number;
    bestStreak: number;
    ratingBefore: number;
    ratingAfter: number;
  } | null>(null);

  const startedAt = useRef<number>(0);
  const saved = useRef(false);
  const resultsRef = useRef<Result[]>([]);
  const runMissesRef = useRef<RunMiss[]>([]);
  const strikesRef = useRef(0);
  const stormSideRef = useRef<"w" | "b" | null>(null);

  useEffect(() => {
    setJumpAheadState(readJumpAhead());
  }, []);

  const puzzle = puzzles[index];

  const loaded = useMemo(() => {
    if (!fen) return { chess: new Chess(FALLBACK_FEN), ok: false };
    try {
      return { chess: new Chess(fen), ok: true };
    } catch {
      return { chess: new Chess(FALLBACK_FEN), ok: false };
    }
  }, [fen]);
  const game = loaded.chess;
  /** Locked to the puzzle start — live turn flips after every ply and remounts look like a board flip. */
  const solverColor = (puzzle?.fen.split(/\s+/)[1] === "b" ? "b" : "w") as "w" | "b";

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setError("You need to be signed in.");
      setPhase("error");
      return;
    }

    let cancelled = false;
    setPhase("loading");
    setError("");

    const recentKey = "abc_recent_puzzle_ids";
    let excludeQuery = "";
    try {
      const stored = sessionStorage.getItem(recentKey);
      if (stored) {
        const ids = JSON.parse(stored);
        if (Array.isArray(ids) && ids.length > 0) {
          excludeQuery = `&exclude=${encodeURIComponent(ids.slice(-50).join(","))}`;
        }
      }
    } catch {}

    apiFetch<{ rating: number; puzzles: ClientPuzzle[] }>(`/api/puzzles?count=50${excludeQuery}`)
      .then((data) => {
        if (cancelled) return;
        let playable = data.puzzles.filter(puzzleIsPlayable);
        if (playable.length === 0) {
          setError("Could not load a playable puzzle set.");
          setPhase("error");
          return;
        }

        try {
          const currentIds = playable.map((p) => p.puzzleId);
          sessionStorage.setItem(recentKey, JSON.stringify(currentIds.slice(0, 50)));
        } catch {}

        if (isStorm) {
          const shuffled = shuffleMatePuzzles(playable);
          const side = sideToMoveFromFen(shuffled[0].fen);
          stormSideRef.current = side;
          const matching = filterPuzzlesBySideToMove(shuffled, side);
          playable = shuffleMatePuzzles(matching.length > 0 ? matching : shuffled);
        } else {
          stormSideRef.current = null;
          playable = shuffleMatePuzzles(playable);
        }
        setPuzzles(playable);
        setIndex(0);
        setMoveIndex(0);
        setFeedback("none");
        setMiss(null);
        setClockStarted(false);
        deadline.current = null;
        frozenTime.current = null;
        startedAt.current = 0;
        const first = playable[0];
        if (first.initialFen && first.opening) {
          setFen(first.initialFen);
          setLastMove(null);
          setIntroPending(true);
        } else {
          setFen(first.fen);
          setLastMove(null);
          setIntroPending(false);
        }
        setPhase("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(errorMessage(err, "Could not load puzzles."));
        setPhase("error");
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, loadId, isStorm]);

  const playAgain = useCallback(() => {
    saved.current = false;
    resultsRef.current = [];
    deadline.current = null;
    frozenTime.current = null;
    startedAt.current = 0;
    runMissesRef.current = [];
    setRunMisses([]);
    setReviewIndex(0);
    setClockStarted(false);
    setResults([]);
    setSummary(null);
    setStreak(0);
    setBestStreak(0);
    strikesRef.current = 0;
    setStrikes(0);
    setTimeLeft(config.durationMs);
    setError("");
    setLoadId((n) => n + 1);
  }, [config.durationMs]);

  const finish = useCallback(async () => {
    if (saved.current) return;
    saved.current = true;
    deadline.current = null;
    setPhase(runMissesRef.current.length ? "review" : "finished");
    setReviewIndex(0);

    try {
      const { run } = await apiFetch<{
        run: {
          solved: number;
          missed: number;
          bestStreak: number;
          ratingBefore: number;
          ratingAfter: number;
        };
      }>("/api/puzzles/run", {
        method: "POST",
        body: JSON.stringify({
          mode,
          durationMs: Date.now() - startedAt.current,
          results: resultsRef.current,
        }),
      });
      setSummary(run);
    } catch {
      // Show local numbers if the save fails; the run still happened.
      const solved = resultsRef.current.filter((r) => r.solved).length;
      setSummary({
        solved,
        missed: resultsRef.current.length - solved,
        bestStreak,
        ratingBefore: 0,
        ratingAfter: 0,
      });
    }
  }, [mode, bestStreak]);

  // Clock ticks only after the first move starts it.
  useEffect(() => {
    if (phase !== "running" || !clockStarted) return;
    const id = setInterval(() => {
      if (deadline.current === null) return;
      const remaining = deadline.current - Date.now();
      setTimeLeft(Math.max(0, remaining));
      if (remaining <= 0) void finish();
    }, 100);
    return () => clearInterval(id);
  }, [phase, clockStarted, finish]);

  const startClockIfNeeded = useCallback(() => {
    if (deadline.current !== null) return;
    const ms = frozenTime.current ?? timeLeftRef.current;
    frozenTime.current = null;
    deadline.current = Date.now() + ms;
    setTimeLeft(ms);
    setClockStarted(true);
    if (startedAt.current === 0) startedAt.current = Date.now();
  }, []);

  const addTime = useCallback((ms: number) => {
    if (deadline.current === null) {
      setTimeLeft((t) => Math.max(0, t + ms));
      return;
    }
    deadline.current += ms;
    setTimeLeft(Math.max(0, deadline.current - Date.now()));
  }, []);

  const goToPuzzle = useCallback(
    (next: number) => {
      let i = next;
      while (puzzles[i] && !puzzleIsPlayable(puzzles[i])) i += 1;
      const target = puzzles[i];
      if (!target) {
        void finish();
        return;
      }
      setIndex(i);
      setMoveIndex(0);
      setFeedback("none");
      setMiss(null);
      if (target.initialFen && target.opening) {
        setFen(target.initialFen);
        setLastMove(null);
        setIntroPending(true);
      } else {
        setFen(target.fen);
        setLastMove(null);
        setIntroPending(false);
      }
    },
    [puzzles, finish],
  );

  const pauseClock = useCallback(() => {
    if (deadline.current === null) return;
    frozenTime.current = Math.max(0, deadline.current - Date.now());
    deadline.current = null;
    setTimeLeft(frozenTime.current);
  }, []);

  const resumeClock = useCallback(() => {
    if (frozenTime.current === null) return;
    deadline.current = Date.now() + frozenTime.current;
    setTimeLeft(frozenTime.current);
    frozenTime.current = null;
  }, []);

  const setJumpAhead = useCallback((on: boolean) => {
    setJumpAheadState(on);
    writeJumpAhead(on);
  }, []);

  const continueAfterSolve = useCallback(() => {
    goToPuzzle(index + 1);
  }, [goToPuzzle, index]);

  const continueAfterMiss = useCallback(() => {
    if (config.strikes !== null && strikesRef.current >= config.strikes) {
      void finish();
      return;
    }
    resumeClock();
    goToPuzzle(index + 1);
  }, [config.strikes, finish, resumeClock, goToPuzzle, index]);

  const retryCurrent = useCallback(() => {
    if (phase !== "running" || !puzzle || feedback !== "wrong") return;
    const last = resultsRef.current[resultsRef.current.length - 1];
    if (last?.puzzleId === puzzle.puzzleId && !last.solved) {
      resultsRef.current = resultsRef.current.slice(0, -1);
      setResults(resultsRef.current);
      setStrikes((n) => {
        const next = Math.max(0, n - 1);
        strikesRef.current = next;
        return next;
      });
    }
    setMoveIndex(0);
    setFeedback("none");
    setMiss(null);
    if (puzzle.initialFen && puzzle.opening) {
      setFen(puzzle.initialFen);
      setLastMove(null);
      setIntroPending(true);
    } else {
      setFen(puzzle.fen);
      setLastMove(null);
      setIntroPending(false);
    }
    resumeClock();
  }, [phase, puzzle, feedback, resumeClock]);

  const recordResult = useCallback((puzzleId: string, solved: boolean) => {
    resultsRef.current = [...resultsRef.current, { puzzleId, solved }];
    setResults(resultsRef.current);
  }, []);

  const applyStrike = useCallback(() => {
    const next = strikesRef.current + 1;
    strikesRef.current = next;
    setStrikes(next);
    setStreak(0);
    if (config.penaltyMs) addTime(-config.penaltyMs);
    return config.strikes !== null && next >= config.strikes;
  }, [config.penaltyMs, config.strikes, addTime]);

  const markSolved = useCallback(
    (nextFen: string, from: Square, to: Square) => {
      if (!puzzle) return;
      setFen(nextFen);
      setLastMove({ from, to });
      setFeedback("right");
      recordResult(puzzle.puzzleId, true);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      if (config.bonusMs) addTime(config.bonusMs);
      if (config.comboEvery && nextStreak % config.comboEvery === 0) {
        addTime(config.comboBonusMs);
      }
    },
    [puzzle, recordResult, streak, config.bonusMs, config.comboEvery, config.comboBonusMs, addTime],
  );

  const onMove = useCallback(
    ({ from, to, promotion }: { from: Square; to: Square; promotion?: string }) => {
      if (phase === "review") {
        const current = runMissesRef.current[reviewIndex];
        if (!current || reviewFeedback !== "none") return false;
        const expected = current.solution[reviewPly];
        const played = `${from}${to}${promotion && promotion !== "q" ? promotion : ""}`;
        const expectedBase = expected?.slice(0, 4);
        const correct = expectedBase === `${from}${to}` || expected === played;
        const chess = new Chess();
        try {
          chess.load(reviewFen || current.fen);
        } catch {
          return false;
        }
        const move = playUserMove(chess, { from, to, promotion });
        if (!move) {
          playSound("illegal");
          return false;
        }
        if (!correct && !chess.isCheckmate()) {
          playSound("illegal");
          setReviewFeedback("wrong");
          setReviewLastMove({ from, to });
          return true;
        }
        playMoveResultSound(move, {
          check: chess.inCheck(),
          gameOver: chess.isCheckmate() || chess.isStalemate(),
        });
        const after = reviewPly + 1;
        const reply = current.solution[after];
        if (reply && !chess.isCheckmate()) {
          try {
            chess.move({
              from: reply.slice(0, 2),
              to: reply.slice(2, 4),
              promotion: reply[4] || "q",
            });
            setReviewLastMove({ from: reply.slice(0, 2) as Square, to: reply.slice(2, 4) as Square });
            setReviewPly(after + 1);
          } catch {
            setReviewPly(after);
            setReviewLastMove({ from, to });
          }
        } else {
          setReviewPly(after);
          setReviewLastMove({ from, to });
        }
        setReviewFen(chess.fen());
        if (chess.isCheckmate() || after + (reply ? 1 : 0) >= current.solution.length) {
          setReviewFeedback("right");
        }
        return true;
      }

      if ((phase !== "running" && phase !== "ready") || !puzzle || feedback !== "none" || introPending) {
        return false;
      }

      if (phase === "ready") setPhase("running");
      startClockIfNeeded();

      const expected = puzzle.solution[moveIndex];
      const played = `${from}${to}${promotion && promotion !== "q" ? promotion : ""}`;
      const expectedBase = expected?.slice(0, 4);
      const correct = expectedBase === `${from}${to}` || expected === played;

      const chess = new Chess();
      chess.load(fen);
      const move = playUserMove(chess, { from, to, promotion });
      if (!move) {
        playSound("illegal");
        return false;
      }

      const deliveredMate = chess.isCheckmate() || move.captured === "k";

      if (!correct && !deliveredMate) {
        playSound("illegal");
        const answer = sanFromUci(fen, expected);
        const squares = uciParts(expected);
        recordResult(puzzle.puzzleId, false);
        const out = applyStrike();
        if (!answer || !squares) {
          if (out) void finish();
          else goToPuzzle(index + 1);
          return true;
        }
        const missEntry: RunMiss = {
          puzzleId: puzzle.puzzleId,
          fen: puzzle.fen,
          solution: puzzle.solution,
          played: move.san,
          correct: answer,
          hint: hintFromThemes(puzzle.themes),
          from: squares.from,
          to: squares.to,
        };
        runMissesRef.current = [...runMissesRef.current, missEntry];
        setRunMisses(runMissesRef.current);
        setLastMove({ from: squares.from, to: squares.to });
        setFeedback("wrong");
        setMiss(missEntry);
        if (!isStorm) pauseClock();
        return true;
      }

      playMoveResultSound(move, {
        check: chess.inCheck(),
        gameOver: deliveredMate || chess.isStalemate(),
      });
      setLastMove({ from, to });

      const afterSolverMove = moveIndex + 1;
      const isComplete =
        deliveredMate || chess.isStalemate() || afterSolverMove >= puzzle.solution.length;

      if (!isComplete) {
        const reply = puzzle.solution[afterSolverMove];
        try {
          chess.move({
            from: reply.slice(0, 2),
            to: reply.slice(2, 4),
            promotion: reply[4] || "q",
          });
        } catch {
          markSolved(chess.fen(), from, to);
          setMoveIndex(afterSolverMove);
          return true;
        }
        setFen(chess.fen());
        setLastMove({ from: reply.slice(0, 2) as Square, to: reply.slice(2, 4) as Square });
        const replyMove = chess.history({ verbose: true }).at(-1);
        if (replyMove) {
          playMoveResultSound(replyMove, {
            check: chess.inCheck(),
            gameOver: chess.isCheckmate() || chess.isStalemate(),
          });
        }
        setMoveIndex(afterSolverMove + 1);
        return true;
      }

      markSolved(chess.fen(), from, to);
      setMoveIndex(afterSolverMove);
      return true;
    },
    [
      phase,
      puzzle,
      feedback,
      moveIndex,
      fen,
      index,
      applyStrike,
      markSolved,
      finish,
      goToPuzzle,
      recordResult,
      reviewIndex,
      reviewFen,
      reviewPly,
      reviewFeedback,
      introPending,
      startClockIfNeeded,
      isStorm,
      pauseClock,
    ],
  );

  useEffect(() => {
    if (phase !== "running" || feedback !== "right") return;
    if (!isStorm && !jumpAhead) return;
    const id = window.setTimeout(
      () => goToPuzzle(index + 1),
      isStorm ? STORM_MISS_MS : 700,
    );
    return () => window.clearTimeout(id);
  }, [phase, feedback, jumpAhead, goToPuzzle, index, isStorm]);

  useEffect(() => {
    if (phase !== "running" || feedback !== "wrong" || !isStorm) return;
    const id = window.setTimeout(() => {
      if (config.strikes !== null && strikesRef.current >= config.strikes) {
        void finish();
        return;
      }
      goToPuzzle(index + 1);
    }, STORM_MISS_MS);
    return () => window.clearTimeout(id);
  }, [phase, feedback, config.strikes, finish, goToPuzzle, index, isStorm]);

  const finishReview = useCallback(() => {
    setPhase("finished");
  }, []);

  const retryReview = useCallback(() => {
    const current = runMissesRef.current[reviewIndex];
    if (!current || reviewFeedback !== "wrong") return;
    setReviewFen(current.fen);
    setReviewPly(0);
    setReviewFeedback("none");
    setReviewLastMove(null);
  }, [reviewFeedback, reviewIndex]);

  const continueReview = useCallback(() => {
    if (reviewIndex >= runMissesRef.current.length - 1) {
      setPhase("finished");
      return;
    }
    setReviewIndex((n) => n + 1);
  }, [reviewIndex]);

  const solvedCount = results.filter((r) => r.solved).length;
  const positionOver = useMemo(() => {
    if (!fen) return false;
    if (!loaded.ok) return true;
    try {
      return puzzlePositionIsOver(game);
    } catch {
      return true;
    }
  }, [fen, game, loaded.ok]);

  useEffect(() => {
    if ((phase !== "running" && phase !== "ready") || feedback !== "none" || !puzzle || moveIndex !== 0 || introPending) {
      return;
    }
    if (!puzzleIsPlayable(puzzle) || positionOver) {
      goToPuzzle(index + 1);
    }
  }, [phase, feedback, puzzle, positionOver, goToPuzzle, index, moveIndex, introPending]);

  // Lichess-style: opponent's setup move appears as soon as the puzzle loads.
  useEffect(() => {
    if (!introPending || !puzzle?.initialFen || !puzzle.opening) return;
    const parts = uciParts(puzzle.opening);
    const id = window.setTimeout(() => {
      if (!parts) {
        setFen(puzzle.fen);
        setIntroPending(false);
        return;
      }
      try {
        const chess = new Chess(puzzle.initialFen!);
        const move = chess.move({
          from: parts.from,
          to: parts.to,
          promotion: parts.promotion,
        });
        if (!move) {
          setFen(puzzle.fen);
          setIntroPending(false);
          return;
        }
        setFen(puzzle.fen);
        setLastMove({ from: parts.from, to: parts.to });
        playMoveResultSound(move, {
          check: chess.inCheck(),
          gameOver: chess.isCheckmate() || chess.isStalemate(),
        });
      } catch {
        setFen(puzzle.fen);
      }
      setIntroPending(false);
    }, OPENING_INTRO_MS);
    return () => window.clearTimeout(id);
  }, [introPending, puzzle]);

  const reviewMiss = runMisses[reviewIndex] ?? null;

  useEffect(() => {
    if (!reviewMiss) return;
    setReviewFen(reviewMiss.fen);
    setReviewPly(0);
    setReviewFeedback("none");
    setReviewLastMove(null);
  }, [reviewMiss]);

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
    bestStreak,
    strikes,
    solvedCount,
    attempted: results.length,
    summary,
    playAgain,
    finish,
    finishReview,
    retryReview,
    continueReview,
    reviewFeedback,
    reviewLastMove,
    continueAfterMiss,
    continueAfterSolve,
    retryCurrent,
    miss,
    runMisses,
    reviewMiss,
    reviewGame,
    reviewIndex,
    setReviewIndex,
    jumpAhead,
    setJumpAhead,
    isStorm,
    /** Side the solver plays for this puzzle — fixed for the whole line. */
    solverColor,
    onMove,
  };
}
