"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pickAnyLegalMove } from "@/lib/computerPersonality";
import { pickDefenderUci, uciInBoardRegion, type TeachingBoardSize } from "@/lib/boardRegion";

/**
 * Defending king for mate lessons. Stockfish skill 8 is strong enough to
 * not collapse immediately, but a queen and king still win.
 */
export function useLessonDefender(
  skill = 8,
  enabled = true,
  boardSize: TeachingBoardSize = 8,
) {
  const workerRef = useRef<Worker | null>(null);
  const pending = useRef<{
    resolve: (uci: string) => void;
    reject: (err: Error) => void;
  } | null>(null);
  const [ready, setReady] = useState(false);
  const fenRef = useRef("");

  const constrainUci = useCallback(
    (fen: string, uci: string | null) => {
      if (!uci) return pickDefenderUci(fen, boardSize) ?? pickAnyLegalMove(fen);
      if (boardSize >= 8 || uciInBoardRegion(uci, boardSize)) return uci;
      return pickDefenderUci(fen, boardSize) ?? pickAnyLegalMove(fen);
    },
    [boardSize],
  );

  useEffect(() => {
    if (typeof window === "undefined" || !enabled) return;
    let worker: Worker;
    try {
      worker = new Worker("/sf-worker.js");
    } catch {
      return;
    }
    workerRef.current = worker;
    worker.onmessage = (event) => {
      const msg = String(event.data);
      if (msg === "uciok") {
        worker.postMessage(`setoption name Skill Level value ${skill}`);
        worker.postMessage("isready");
        return;
      }
      if (msg === "readyok") {
        setReady(true);
        return;
      }
      if (!msg.startsWith("bestmove")) return;
      const uci = msg.split(" ")[1];
      const wait = pending.current;
      pending.current = null;
      if (!wait) return;
        if (!uci || uci === "(none)") wait.reject(new Error("no move"));
        else {
          const safe = constrainUci(fenRef.current, uci);
          if (!safe) wait.reject(new Error("no move"));
          else wait.resolve(safe);
        }
    };
    worker.postMessage("uci");
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [skill, enabled, constrainUci]);

  const getMove = useCallback(
    (fen: string) => {
      fenRef.current = fen;
      return new Promise<string>((resolve, reject) => {
        const worker = workerRef.current;
        if (!worker || !ready) {
          reject(new Error("engine not ready"));
          return;
        }
        if (pending.current) {
          pending.current.reject(new Error("cancelled"));
        }
        const wait = { resolve, reject };
        pending.current = wait;
        worker.postMessage("stop");
        worker.postMessage("ucinewgame");
        worker.postMessage(`position fen ${fen}`);
        worker.postMessage("go movetime 800 depth 8");
        window.setTimeout(() => {
          if (pending.current !== wait) return;
          worker.postMessage("stop");
          window.setTimeout(() => {
            if (pending.current !== wait) return;
            pending.current = null;
            const move = constrainUci(fen, pickAnyLegalMove(fen));
            if (move) resolve(move);
            else reject(new Error("engine timeout"));
          }, 400);
        }, 1400);
      });
    },
    [ready, constrainUci],
  );

  const cancel = useCallback(() => {
    workerRef.current?.postMessage("stop");
    if (pending.current) {
      pending.current.reject(new Error("cancelled"));
      pending.current = null;
    }
  }, []);

  return { ready, getMove, cancel };
}
