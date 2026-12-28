"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { parseUciMove } from "@/lib/chessMoves";
import { Chess } from "chess.js";
import {
  fullMoveFromFen,
  pickAnyLegalMove,
  pickBeginnerMove,
  pickBlunderMove,
  pickQuietMove,
  planComputerMove,
  type MoveIntent,
} from "@/lib/computerPersonality";
import { isComputerLevel, type ComputerLevel } from "@/lib/computerOpponents";

interface PendingMove {
  token: number;
  resolve: (move: string) => void;
  reject: (error: Error) => void;
  fen: string;
  intent: MoveIntent;
  thinkMin: number;
  thinkMax: number;
  lastPv: string | null;
  timeoutId?: ReturnType<typeof setTimeout>;
  guardId?: ReturnType<typeof setTimeout>;
}

const ENGINE_READY_MS = 8_000;
const SEARCH_GUARD_EXTRA_MS = 1_500;

function thinkDelay(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function legalUci(fen: string, uci: string | null | undefined) {
  const parsed = parseUciMove(uci);
  if (!parsed) return null;
  try {
    const board = new Chess(fen);
    const played = board.move(parsed);
    return played ? `${played.from}${played.to}${played.promotion ?? ""}` : null;
  } catch {
    return null;
  }
}

function pvFromInfo(msg: string) {
  const match = msg.match(/\spv\s+(\S+)/);
  return match?.[1] ?? null;
}

export function useStockfishOpponent() {
  const workerRef = useRef<Worker | null>(null);
  const readyRef = useRef(false);
  const tokenRef = useRef(0);
  const searchingRef = useRef(false);
  const [isReady, setIsReady] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingMoveRef = useRef<PendingMove | null>(null);
  const blundersUsedRef = useRef(0);

  const clearPendingTimers = useCallback((pending: PendingMove | null) => {
    if (!pending) return;
    if (pending.timeoutId) clearTimeout(pending.timeoutId);
    if (pending.guardId) clearTimeout(pending.guardId);
    pending.timeoutId = undefined;
    pending.guardId = undefined;
  }, []);

  const finishMove = useCallback((pending: PendingMove, move: string) => {
    if (pendingMoveRef.current !== pending) return;
    searchingRef.current = false;
    clearPendingTimers(pending);
    pending.timeoutId = setTimeout(() => {
      if (pendingMoveRef.current !== pending) return;
      pendingMoveRef.current = null;
      pending.resolve(move);
      setIsThinking(false);
    }, thinkDelay(pending.thinkMin, pending.thinkMax));
  }, [clearPendingTimers]);

  const playFallback = useCallback(
    (pending: PendingMove, reason: string) => {
      const move =
        pending.intent === "blunder"
          ? legalUci(pending.fen, pickBlunderMove(pending.fen, pending.lastPv))
          : pending.intent === "beginner"
            ? legalUci(pending.fen, pickBeginnerMove(pending.fen))
            : pending.intent === "quiet"
              ? legalUci(pending.fen, pickQuietMove(pending.fen))
              : legalUci(pending.fen, pending.lastPv) ??
                legalUci(pending.fen, pickAnyLegalMove(pending.fen));
      if (!move) {
        clearPendingTimers(pending);
        pendingMoveRef.current = null;
        searchingRef.current = false;
        setIsThinking(false);
        pending.reject(new Error(reason));
        return;
      }
      if (pending.intent === "blunder" && move !== pending.lastPv) {
        blundersUsedRef.current += 1;
      }
      finishMove(pending, move);
    },
    [clearPendingTimers, finishMove],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    let worker: Worker;
    try {
      worker = new Worker("/sf-worker.js");
    } catch (e: unknown) {
      const detail = e instanceof Error ? e.message : String(e);
      queueMicrotask(() => setError("Worker create failed: " + detail));
      return;
    }

    workerRef.current = worker;
    readyRef.current = false;

    worker.onmessage = (e) => {
      const msg = String(e.data);

      if (msg.startsWith("sf-debug:") || msg.startsWith("sf-error:")) {
        if (msg.startsWith("sf-error:")) setError(msg);
        return;
      }

      if (msg === "uciok") {
        worker.postMessage("isready");
        return;
      }

      if (msg === "readyok") {
        readyRef.current = true;
        setIsReady(true);
        setError(null);
        return;
      }

      const pending = pendingMoveRef.current;
      if (pending && msg.startsWith("info")) {
        const pv = pvFromInfo(msg);
        if (pv) pending.lastPv = pv;
      }

      if (!msg.startsWith("bestmove")) return;
      if (!pending || !searchingRef.current) return;

      const moveMatch = msg.match(/^bestmove (\S+)/);
      const engineMove =
        moveMatch && moveMatch[1] !== "(none)"
          ? legalUci(pending.fen, moveMatch[1])
          : null;

      let finalMove = engineMove;
      if (pending.intent === "blunder") {
        finalMove = legalUci(pending.fen, pickBlunderMove(pending.fen, engineMove)) ?? engineMove;
        if (finalMove && finalMove !== engineMove) blundersUsedRef.current += 1;
      } else if (pending.intent === "beginner") {
        finalMove = legalUci(pending.fen, pickBeginnerMove(pending.fen)) ?? engineMove;
      } else if (pending.intent === "quiet") {
        finalMove = legalUci(pending.fen, pickQuietMove(pending.fen)) ?? engineMove;
      } else if (!finalMove) {
        finalMove = legalUci(pending.fen, pending.lastPv);
      }
      if (!finalMove) {
        playFallback(pending, "No legal move");
        return;
      }

      clearPendingTimers(pending);
      finishMove(pending, finalMove);
    };

    worker.onerror = (err) => {
      setError("Worker error: " + (err.message || "unknown"));
      const pending = pendingMoveRef.current;
      if (!pending) return;
      clearPendingTimers(pending);
      playFallback(pending, "Worker error: " + (err.message || "unknown"));
    };

    worker.postMessage("uci");

    return () => {
      const pending = pendingMoveRef.current;
      if (pending) {
        clearPendingTimers(pending);
        pendingMoveRef.current = null;
        pending.reject(new Error("Move calculation cancelled"));
      }
      readyRef.current = false;
      searchingRef.current = false;
      worker.terminate();
      workerRef.current = null;
    };
  }, [clearPendingTimers, finishMove, playFallback]);

  const getMove = useCallback(
    (
      fen: string,
      difficulty: ComputerLevel,
      opts?: { strong?: boolean },
    ): Promise<string> => {
      return new Promise((resolve, reject) => {
        if (pendingMoveRef.current) {
          reject(new Error("Already calculating a move"));
          return;
        }

        const plan = planComputerMove({
          level: isComputerLevel(difficulty) ? difficulty : 1,
          fullMove: fullMoveFromFen(fen),
          blundersUsed: blundersUsedRef.current,
          strong: Boolean(opts?.strong),
        });

        const token = (tokenRef.current += 1);
        const pending: PendingMove = {
          token,
          resolve,
          reject,
          fen,
          intent: plan.intent,
          thinkMin: plan.thinkMin,
          thinkMax: plan.thinkMax,
          lastPv: null,
        };
        pendingMoveRef.current = pending;
        setIsThinking(true);

        if (
          plan.intent === "beginner" ||
          plan.intent === "blunder" ||
          plan.intent === "quiet"
        ) {
          playFallback(pending, "No legal move");
          return;
        }

        const startSearch = () => {
          if (pendingMoveRef.current !== pending) return;
          const worker = workerRef.current;
          if (!worker || !readyRef.current) {
            playFallback(pending, "Stockfish not ready");
            return;
          }
          searchingRef.current = true;
          worker.postMessage("ucinewgame");
          worker.postMessage(`position fen ${fen}`);
          // Movetime first: browser WASM Stockfish 10 can ignore depth-only
          // searches and never yield a bestmove. Nodes keep a 500ms search
          // from running out to full strength.
          const nodes = plan.nodes > 0 ? ` nodes ${plan.nodes}` : "";
          worker.postMessage(`go movetime ${plan.movetimeMs} depth ${plan.depth}${nodes}`);
          pending.guardId = setTimeout(() => {
            if (pendingMoveRef.current !== pending) return;
            worker.postMessage("stop");
            pending.guardId = setTimeout(() => {
              if (pendingMoveRef.current !== pending) return;
              playFallback(pending, "Engine search timeout");
            }, 400);
          }, plan.movetimeMs + SEARCH_GUARD_EXTRA_MS);
        };

        const kickOff = () => {
          if (pendingMoveRef.current !== pending) return;
          if (readyRef.current && workerRef.current) {
            startSearch();
            return;
          }
          const started = Date.now();
          const poll = window.setInterval(() => {
            if (pendingMoveRef.current !== pending) {
              window.clearInterval(poll);
              return;
            }
            if (readyRef.current && workerRef.current) {
              window.clearInterval(poll);
              startSearch();
              return;
            }
            if (Date.now() - started >= ENGINE_READY_MS) {
              window.clearInterval(poll);
              playFallback(pending, "Stockfish not ready");
            }
          }, 50);
        };

        // Let a cancelled search emit bestmove before we start a new one.
        pending.timeoutId = setTimeout(kickOff, 60);
      });
    },
    [playFallback],
  );

  const cancel = useCallback(() => {
    tokenRef.current += 1;
    const worker = workerRef.current;
    if (worker && searchingRef.current) worker.postMessage("stop");
    searchingRef.current = false;

    const pending = pendingMoveRef.current;
    if (pending) {
      clearPendingTimers(pending);
      pendingMoveRef.current = null;
      pending.reject(new Error("Move calculation cancelled"));
    }

    setIsThinking(false);
  }, [clearPendingTimers]);

  const reset = useCallback(() => {
    cancel();
    blundersUsedRef.current = 0;
  }, [cancel]);

  return {
    getMove,
    isThinking,
    isReady,
    error,
    cancel,
    reset,
  };
}
