"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { BEST_MOVE_DEPTH } from "@/lib/constants";

interface StockfishState {
  evaluation: number | null;
  bestMove: string | null;
  bestMoveFen: string | null;
  /** UCI tokens from the latest `info ... pv` line. */
  pv: string[];
  depth: number;
  isReady: boolean;
  isAnalyzing: boolean;
  error: string | null;
}

function pvFromInfo(msg: string): string[] {
  const pvMatch = msg.match(/ pv (.+)$/);
  if (!pvMatch) return [];
  return pvMatch[1]
    .trim()
    .split(/\s+/)
    .filter((token) => /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(token));
}

type PendingBest = {
  fen: string;
  resolve: (move: string) => void;
  reject: (error: Error) => void;
  timeoutId: ReturnType<typeof setTimeout>;
};

export function useStockfish(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const workerRef = useRef<Worker | null>(null);
  const goFenRef = useRef<string | null>(null);
  const pendingBestRef = useRef<PendingBest | null>(null);
  const [state, setState] = useState<StockfishState>({
    evaluation: null,
    bestMove: null,
    bestMoveFen: null,
    pv: [],
    depth: 0,
    isReady: false,
    isAnalyzing: false,
    error: null,
  });

  useEffect(() => {
    if (typeof window === "undefined" || !enabled) {
      setState({
        evaluation: null,
        bestMove: null,
        bestMoveFen: null,
        pv: [],
        depth: 0,
        isReady: false,
        isAnalyzing: false,
        error: null,
      });
      return;
    }

    let worker: Worker;
    try {
      worker = new Worker("/sf-worker.js");
    } catch (e: unknown) {
      const detail = e instanceof Error ? e.message : String(e);
      // Deferred so the failure does not re-render inside this effect.
      queueMicrotask(() =>
        setState((s) => ({ ...s, error: "Worker create failed: " + detail })),
      );
      return;
    }

    workerRef.current = worker;

    worker.onmessage = (e) => {
      const msg = String(e.data);

      if (msg.startsWith("sf-debug:") || msg.startsWith("sf-error:")) {
        if (msg.startsWith("sf-error:")) {
          setState((s) => ({ ...s, error: msg }));
        }
        return;
      }

      if (msg === "uciok") {
        worker.postMessage("isready");
        return;
      }

      if (msg === "readyok") {
        setState((s) => ({ ...s, isReady: true, error: null }));
        return;
      }

      if (msg.startsWith("info") && msg.includes("score cp")) {
        const cpMatch = msg.match(/score cp (-?\d+)/);
        const depthMatch = msg.match(/depth (\d+)/);
        const pv = pvFromInfo(msg);
        if (cpMatch) {
          setState((s) => ({
            ...s,
            evaluation: parseInt(cpMatch[1], 10),
            depth: depthMatch ? parseInt(depthMatch[1], 10) : s.depth,
            bestMove: pv[0] ?? s.bestMove,
            bestMoveFen: goFenRef.current,
            pv: pv.length ? pv : s.pv,
          }));
        }
      }

      if (msg.startsWith("info") && msg.includes("score mate")) {
        const mateMatch = msg.match(/score mate (-?\d+)/);
        const pv = pvFromInfo(msg);
        if (mateMatch) {
          const mateIn = parseInt(mateMatch[1], 10);
          setState((s) => ({
            ...s,
            evaluation: mateIn > 0 ? 9999 : -9999,
            depth: 99,
            bestMove: pv[0] ?? s.bestMove,
            bestMoveFen: goFenRef.current,
            pv: pv.length ? pv : s.pv,
          }));
        }
      }

      if (msg.startsWith("bestmove")) {
        const bm = msg.split(" ")[1];
        const fen = goFenRef.current;
        setState((s) => ({
          ...s,
          bestMove: bm && bm !== "(none)" ? bm : s.bestMove,
          bestMoveFen: bm && bm !== "(none)" ? fen : s.bestMoveFen,
          pv:
            bm && bm !== "(none)" && s.bestMoveFen === fen && s.pv[0] === bm
              ? s.pv
              : bm && bm !== "(none)"
                ? [bm, ...s.pv.filter((move) => move !== bm)]
                : s.pv,
          isAnalyzing: false,
        }));
        const pending = pendingBestRef.current;
        if (pending && pending.fen === fen) {
          pendingBestRef.current = null;
          clearTimeout(pending.timeoutId);
          if (bm && bm !== "(none)") pending.resolve(bm);
          else pending.reject(new Error("No best move"));
        }
      }
    };

    worker.onerror = (err) => {
      setState((s) => ({ ...s, error: "Worker error: " + (err.message || "unknown") }));
    };

    // Send immediately -- stockfish queues commands until WASM is ready
    worker.postMessage("uci");

    return () => {
      const pending = pendingBestRef.current;
      if (pending) {
        clearTimeout(pending.timeoutId);
        pendingBestRef.current = null;
        pending.reject(new Error("cancelled"));
      }
      worker.terminate();
      workerRef.current = null;
    };
  }, [enabled]);

  const analyze = useCallback((fen: string, depth = BEST_MOVE_DEPTH) => {
    const w = workerRef.current;
    if (!w) return;
    const pending = pendingBestRef.current;
    if (pending && pending.fen !== fen) {
      pendingBestRef.current = null;
      clearTimeout(pending.timeoutId);
      pending.reject(new Error("cancelled"));
    }
    goFenRef.current = fen;
    w.postMessage("stop");
    w.postMessage("ucinewgame");
    w.postMessage(`position fen ${fen}`);
    w.postMessage(`go movetime 2500 depth ${depth}`);
    setState((s) => ({
      ...s,
      isAnalyzing: true,
      ...(s.bestMoveFen !== fen
        ? { evaluation: null, bestMove: null, bestMoveFen: null, pv: [], depth: 0 }
        : {}),
    }));
  }, []);

  const getBestMove = useCallback(
    (fen: string, depth = BEST_MOVE_DEPTH) => {
      return new Promise<string>((resolve, reject) => {
        const w = workerRef.current;
        if (!w) {
          reject(new Error("Engine not ready"));
          return;
        }
        const previous = pendingBestRef.current;
        if (previous) {
          clearTimeout(previous.timeoutId);
          previous.reject(new Error("cancelled"));
        }
        const timeoutId = setTimeout(() => {
          if (pendingBestRef.current?.fen === fen) {
            pendingBestRef.current = null;
            w.postMessage("stop");
            reject(new Error("Hint analysis timeout"));
          }
        }, 8_000);
        pendingBestRef.current = { fen, resolve, reject, timeoutId };
        analyze(fen, depth);
      });
    },
    [analyze],
  );

  const stop = useCallback(() => {
    workerRef.current?.postMessage("stop");
    const pending = pendingBestRef.current;
    if (pending) {
      clearTimeout(pending.timeoutId);
      pendingBestRef.current = null;
      pending.reject(new Error("cancelled"));
    }
    setState((s) => ({ ...s, isAnalyzing: false }));
  }, []);

  return { ...state, analyze, getBestMove, stop };
}
