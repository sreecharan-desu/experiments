"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { isPremoveLegal, type Premove } from "@/lib/premove";

/**
 * Queue one premove while it's the opponent's turn; auto-play it (no thinking
 * delay) as soon as our turn arrives and the move is still legal.
 */
export function usePremove(options: {
  enabled: boolean;
  fen: string;
  /** True when this client should move now. */
  myTurn: boolean;
  onPlay: (move: { from: Square; to: Square; promotion?: string }) => boolean | void;
}) {
  const { enabled, fen, myTurn, onPlay } = options;
  const [premove, setPremoveState] = useState<Premove | null>(null);
  const playingRef = useRef(false);
  const onPlayRef = useRef(onPlay);
  onPlayRef.current = onPlay;

  const clearPremove = useCallback(() => {
    setPremoveState(null);
    playingRef.current = false;
  }, []);

  const setPremove = useCallback(
    (move: Premove | null) => {
      if (!enabled) {
        setPremoveState(null);
        return;
      }
      setPremoveState(move);
    },
    [enabled],
  );

  // Drop a stale premove if the from-piece disappeared while waiting.
  useEffect(() => {
    if (!premove || myTurn) return;
    try {
      const g = new Chess(fen);
      if (!g.get(premove.from)) setPremoveState(null);
    } catch {
      setPremoveState(null);
    }
  }, [fen, premove, myTurn]);

  // Auto-execute when our turn begins.
  useEffect(() => {
    if (!enabled || !myTurn || !premove || playingRef.current) return;
    const pending = premove;
    if (!isPremoveLegal(fen, pending)) {
      setPremoveState(null);
      return;
    }
    playingRef.current = true;
    setPremoveState(null);
    const ok = onPlayRef.current({
      from: pending.from,
      to: pending.to,
      promotion: pending.promotion,
    });
    if (ok === false) {
      playingRef.current = false;
    } else {
      queueMicrotask(() => {
        playingRef.current = false;
      });
    }
  }, [enabled, myTurn, fen, premove]);

  useEffect(() => {
    if (!enabled) setPremoveState(null);
  }, [enabled]);

  return { premove, setPremove, clearPremove };
}
