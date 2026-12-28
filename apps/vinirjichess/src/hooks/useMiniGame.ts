"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Color, type Square } from "chess.js";
import { playMoveResultSound, playSound } from "@/lib/moveSound";
import type { PlayLevel } from "@/lib/play/learningPath";
import {
  evaluateMiniGame,
  miniIgnoresCheck,
  pickMiniOpponentMove,
  playMiniMove,
} from "@/lib/play/miniGame";
import { inBoardRegion } from "@/lib/boardRegion";
import { parseUciMove } from "@/lib/chessMoves";
import { computerOpponent } from "@/lib/computerOpponents";

const REPLY_MS = 420;

export function useMiniGame(level: PlayLevel) {
  const mini = level.mini!;
  const ignoreCheck = miniIgnoresCheck(mini.winRule);
  const [game, setGame] = useState(() => new Chess(mini.startFen));
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{
    winner: Color | "draw";
    won: boolean;
    reason: string;
  } | null>(null);
  const gameRef = useRef(game);
  gameRef.current = game;
  const playerColorRef = useRef(playerColor);
  playerColorRef.current = playerColor;

  const opponent = useMemo(() => computerOpponent(level.level), [level.level]);

  // For pawn-race, the pawn lane count changes from the lobby UI.
  // When that happens, refresh the preview position if the game hasn't started yet.
  useEffect(() => {
    if (started) return;
    setGame(new Chess(mini.startFen));
    setLastMove(null);
    setOutcome(null);
    setBusy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mini.startFen, started]);

  const finishIfNeeded = useCallback(
    (position: Chess) => {
      const result = evaluateMiniGame(position, mini.winRule, mini.viewport);
      if (!result) return false;
      const won = result.winner !== "draw" && result.winner === playerColorRef.current;
      setOutcome({ winner: result.winner, won, reason: result.reason });
      playSound(won ? "end" : "illegal");
      return true;
    },
    [mini],
  );

  const reply = useCallback(() => {
    const fen = gameRef.current.fen();
    const uci = pickMiniOpponentMove(fen, mini.winRule, mini.viewport);
    if (!uci) {
      // Opponent's turn but no playable move — prefer a real terminal
      // evaluation; otherwise the side that cannot move loses / player wins.
      if (!finishIfNeeded(new Chess(fen))) {
        setOutcome({
          winner: playerColorRef.current,
          won: true,
          reason: "Opponent has no moves",
        });
      }
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      const next = new Chess(fen);
      const parsed = parseUciMove(uci);
      if (!parsed) {
        setBusy(false);
        setOutcome({
          winner: playerColorRef.current,
          won: true,
          reason: "Opponent could not move",
        });
        return;
      }
      const move = playMiniMove(next, parsed, ignoreCheck);
      if (!move) {
        setBusy(false);
        setOutcome({
          winner: playerColorRef.current,
          won: true,
          reason: "Opponent could not move",
        });
        return;
      }
      playMoveResultSound(move, {
        check: ignoreCheck ? false : next.inCheck(),
        gameOver: Boolean(evaluateMiniGame(next, mini.winRule, mini.viewport)),
      });
      setGame(next);
      setLastMove({ from: parsed.from, to: parsed.to });
      finishIfNeeded(next);
      setBusy(false);
    }, REPLY_MS);
  }, [finishIfNeeded, mini, ignoreCheck]);

  useEffect(() => {
    if (!started || busy || outcome) return;
    if (game.turn() !== playerColor) reply();
  }, [started, busy, outcome, game, playerColor, reply]);

  const start = useCallback((color: "w" | "b") => {
    setPlayerColor(color);
    setGame(new Chess(mini.startFen));
    setLastMove(null);
    setOutcome(null);
    setBusy(false);
    setStarted(true);
    playSound("start");
  }, [mini.startFen]);

  const reset = useCallback(() => {
    setStarted(false);
    setOutcome(null);
    setBusy(false);
    setGame(new Chess(mini.startFen));
    setLastMove(null);
  }, [mini.startFen]);

  const onMove = useCallback(
    ({ from, to, promotion }: { from: Square; to: Square; promotion?: string }) => {
      if (!started || busy || outcome) return false;
      if (game.turn() !== playerColor) return false;
      if (
        !inBoardRegion(from, mini.viewport) ||
        !inBoardRegion(to, mini.viewport)
      ) {
        playSound("illegal");
        return false;
      }

      const piece = game.get(from);
      if (mini.winRule === "pawn-race" && piece?.type !== "p") {
        playSound("illegal");
        return false;
      }

      const next = new Chess(game.fen());
      const move = playMiniMove(next, { from, to, promotion }, ignoreCheck);
      if (!move) {
        playSound("illegal");
        return false;
      }

      playMoveResultSound(move, {
        check: ignoreCheck ? false : next.inCheck(),
        gameOver: Boolean(evaluateMiniGame(next, mini.winRule, mini.viewport)),
      });
      setGame(next);
      setLastMove({ from, to });
      if (finishIfNeeded(next)) return true;
      return true;
    },
    [started, busy, outcome, game, playerColor, mini, finishIfNeeded, ignoreCheck],
  );

  return {
    game,
    lastMove,
    playerColor,
    started,
    busy,
    outcome,
    opponent,
    ignoreCheck,
    viewport: mini.viewport,
    start,
    reset,
    onMove,
  };
}
