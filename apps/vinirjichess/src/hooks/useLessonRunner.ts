"use client";

import { useCallback, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import type { Lesson, LessonStep } from "../lib/lessons/curriculum";
import { inBoardRegion } from "../lib/boardRegion";
import { uciInBoardRegion } from "../lib/boardRegion";
import { playMoveResultSound, playSound } from "../lib/moveSound";
import { playUserMove } from "../lib/promotion";

export type StepOutcome = "idle" | "correct" | "wrong" | "done";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function fenFor(step: LessonStep) {
  return "fen" in step && step.fen ? step.fen : START_FEN;
}

/** Rewrites a FEN so it is white's turn again. */
function forceWhiteToMove(fen: string) {
  const parts = fen.split(" ");
  parts[1] = "w";
  // Reset en passant, which is only valid for the move right after a double step.
  parts[3] = "-";
  return parts.join(" ");
}

function matchesAnswer(
  move: { san: string; from: string; to: string },
  answers: string[],
) {
  const coords = `${move.from}${move.to}`;
  return answers.some((a) => a === move.san || a === coords);
}

function countBlackPieces(chess: Chess) {
  return chess
    .board()
    .flat()
    .filter((c) => c && c.color === "b" && c.type !== "k").length;
}

export function useLessonRunner(lesson: Lesson) {
  const [stepIndex, setStepIndex] = useState(0);
  const [outcome, setOutcome] = useState<StepOutcome>("idle");
  const [showHint, setShowHint] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [fen, setFen] = useState(() => fenFor(lesson.steps[0]));
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);

  const step = lesson.steps[stepIndex];
  const isLastStep = stepIndex === lesson.steps.length - 1;

  const game = useMemo(() => {
    const chess = new Chess();
    try {
      chess.load(fen);
    } catch {
      chess.load(START_FEN);
    }
    return chess;
  }, [fen]);

  const goToStep = useCallback(
    (index: number) => {
      const next = lesson.steps[index];
      if (!next) return;
      setStepIndex(index);
      setFen(fenFor(next));
      setOutcome(next.kind === "explain" ? "done" : "idle");
      setShowHint(false);
      setAttempts(0);
      setLastMove(null);
    },
    [lesson],
  );

  const restartStep = useCallback(() => {
    setFen(fenFor(step));
    setOutcome(step.kind === "explain" ? "done" : "idle");
    setLastMove(null);
  }, [step]);

  const advance = useCallback(() => {
    if (isLastStep) {
      setCompleted(true);
      playSound("end");
      return;
    }
    goToStep(stepIndex + 1);
  }, [isLastStep, goToStep, stepIndex]);

  const onMove = useCallback(
    ({ from, to, promotion }: { from: Square; to: Square; promotion?: string }) => {
      if (step.kind === "explain" || outcome === "correct") return false;

      const chess = new Chess();
      chess.load(fen);

      const move = playUserMove(chess, { from, to, promotion });
      if (!move) {
        playSound("illegal");
        return false;
      }

      setLastMove({ from, to });
      playMoveResultSound(move, { check: chess.inCheck() });

      if (step.kind === "move") {
        if (matchesAnswer(move, step.answers)) {
          // Play the scripted reply so the board reads naturally.
          if (step.reply) {
            try {
              chess.move(step.reply);
            } catch {
              // A bad reply in the lesson data should not block the student.
            }
          }
          setFen(chess.fen());
          setOutcome("correct");
        } else {
          setAttempts((n) => n + 1);
          setOutcome("wrong");
          // Snap back so the student retries from the same position.
          setTimeout(() => {
            setFen(fenFor(step));
            setLastMove(null);
            setOutcome("idle");
          }, 700);
        }
        return true;
      }

      // Goal steps: capture-all hands the move back to white.
      // Checkmate goals leave the turn as-is so a defending engine can reply.
      if (step.goal === "checkmate") {
        setFen(chess.fen());
        if (chess.isCheckmate()) {
          setOutcome(chess.turn() === "b" ? "correct" : "wrong");
        } else if (chess.isDraw() || chess.isStalemate()) {
          setOutcome("wrong");
        }
        return true;
      }

      const remaining = countBlackPieces(chess);
      setFen(forceWhiteToMove(chess.fen()));
      if (remaining === 0) setOutcome("correct");
      return true;
    },
    [step, fen, outcome],
  );

  const playEngineUci = useCallback(
    (uci: string) => {
      if (outcome === "correct" || step.kind !== "goal" || step.goal !== "checkmate") {
        return false;
      }
      const boardSize = lesson.boardSize ?? 8;
      if (boardSize < 8 && !uciInBoardRegion(uci, boardSize)) {
        return false;
      }
      const chess = new Chess();
      try {
        chess.load(fen);
      } catch {
        return false;
      }
      if (chess.turn() !== "b") return false;
      let move;
      try {
        move = chess.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4] || "q",
        });
      } catch {
        move = null;
      }
      if (!move) return false;
      setLastMove({ from: move.from as Square, to: move.to as Square });
      playMoveResultSound(move, { check: chess.inCheck() });
      setFen(chess.fen());
      if (chess.isCheckmate()) {
        setOutcome(chess.turn() === "b" ? "correct" : "wrong");
      } else if (chess.isDraw() || chess.isStalemate()) {
        setOutcome("wrong");
      }
      return true;
    },
    [fen, outcome, step, lesson.boardSize],
  );

  const targetsLeft = step.kind === "goal" ? countBlackPieces(game) : 0;

  const hintOrigins = useMemo(() => {
    if (!showHint) return [] as Square[];
    const origins = new Set<Square>();

    if (step.kind === "move") {
      for (const answer of step.answers) {
        if (/^[a-h][1-8][a-h][1-8]/.test(answer)) {
          origins.add(answer.slice(0, 2) as Square);
          continue;
        }
        const match = game.moves({ verbose: true }).find((m) => m.san === answer);
        if (match) origins.add(match.from as Square);
      }
    }

    if (step.kind === "goal" || origins.size === 0) {
      const boardSize = lesson.boardSize ?? 8;
      const capturing: Square[] = [];
      const others: Square[] = [];
      for (const row of game.board()) {
        for (const cell of row) {
          if (!cell || cell.color !== "w") continue;
          if (boardSize < 8 && !inBoardRegion(cell.square, boardSize)) continue;
          const moves = game.moves({ square: cell.square, verbose: true });
          const visible = moves.filter(
            (m) => boardSize >= 8 || inBoardRegion(m.to, boardSize),
          );
          if (!visible.length) continue;
          if (visible.some((m) => m.captured)) capturing.push(cell.square);
          else if (cell.type !== "k") others.push(cell.square);
        }
      }
      for (const sq of capturing.length ? capturing : others) origins.add(sq);
    }

    return [...origins];
  }, [showHint, step, game, lesson.boardSize]);

  return {
    step,
    stepIndex,
    stepCount: lesson.steps.length,
    game,
    fen,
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
    goToStep,
    restartStep,
    revealHint: () => setShowHint(true),
    hintOrigins,
  };
}
