"use client";

import { useCallback, useMemo, useState } from "react";
import { Chess, Square } from "chess.js";
import { playMoveResultSound } from "../lib/moveSound";

export type GameOutcome = {
  result: "white" | "black" | "draw";
  reason: string;
};

export type MoveInput = { from: Square; to: Square; promotion?: string };

/**
 * Owns the chess.js position and the derived state every board screen needs.
 * Shared by computer play, live tournament games, lessons and puzzles so the
 * move/sound/outcome rules are written once.
 */
export function useChessGame(initialFen?: string, options: { sound?: boolean } = {}) {
  const { sound = true } = options;
  const [game, setGame] = useState(() => new Chess(initialFen));
  const [moveList, setMoveList] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  // State rather than a ref: the review position is derived during render,
  // and reading a ref there is not safe.
  const [startFen, setStartFen] = useState(initialFen);

  const detectOutcome = useCallback((position: Chess): GameOutcome | null => {
    if (position.isCheckmate()) {
      return { result: position.turn() === "w" ? "black" : "white", reason: "Checkmate" };
    }
    if (position.isDraw()) {
      if (position.isStalemate()) return { result: "draw", reason: "Stalemate" };
      if (position.isThreefoldRepetition())
        return { result: "draw", reason: "Threefold repetition" };
      if (position.isInsufficientMaterial())
        return { result: "draw", reason: "Insufficient material" };
      return { result: "draw", reason: "Fifty-move rule" };
    }
    return null;
  }, []);

  const makeMove = useCallback(
    (move: MoveInput) => {
      if (outcome) return null;

      const next = new Chess(game.fen());
      let applied;
      try {
        applied = next.move(move);
      } catch {
        return null;
      }
      if (!applied) return null;

      const finished = detectOutcome(next);

      setGame(next);
      setMoveList((prev) => [...prev, applied.san]);
      setLastMove({ from: move.from, to: move.to });
      setOutcome(finished);
      setCursor(null);

      if (sound) {
        playMoveResultSound(applied, {
          check: next.inCheck(),
          gameOver: Boolean(finished),
        });
      }

      return applied;
    },
    [game, outcome, detectOutcome, sound],
  );

  const reset = useCallback(
    (fen?: string) => {
      const next = fen ?? startFen;
      setStartFen(next);
      setGame(new Chess(next));
      setMoveList([]);
      setLastMove(null);
      setOutcome(null);
      setCursor(null);
    },
    [startFen],
  );

  /** Replays the game up to `index` for review; null means the live position. */
  const positionAt = useCallback(
    (index: number | null) => {
      if (index === null) return game;
      const replay = new Chess(startFen);
      for (let i = 0; i <= index && i < moveList.length; i += 1) {
        try {
          replay.move(moveList[i]);
        } catch {
          break;
        }
      }
      return replay;
    },
    [game, moveList, startFen],
  );

  const resign = useCallback((loser: "white" | "black") => {
    setOutcome({ result: loser === "white" ? "black" : "white", reason: "Resignation" });
  }, []);

  const timeout = useCallback((loser: "white" | "black") => {
    setOutcome({ result: loser === "white" ? "black" : "white", reason: "Timeout" });
  }, []);

  const agreeDraw = useCallback(() => {
    setOutcome({ result: "draw", reason: "Agreement" });
  }, []);

  const turn = game.turn();
  const inCheck = game.inCheck();
  const viewGame = useMemo(() => positionAt(cursor), [positionAt, cursor]);

  return {
    game,
    /** The position being displayed, which may be a past move during review. */
    viewGame,
    fen: game.fen(),
    turn,
    inCheck,
    moveList,
    lastMove,
    outcome,
    cursor,
    setCursor,
    makeMove,
    reset,
    resign,
    timeout,
    agreeDraw,
    setOutcome,
  };
}
