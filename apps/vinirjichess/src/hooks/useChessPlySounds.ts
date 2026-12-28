"use client";

import { useEffect, useRef } from "react";
import { Chess } from "chess.js";
import { playMoveResultSound } from "@/lib/moveSound";

/** Play a move sound whenever review ply changes (skip the position already on screen). */
export function useChessPlySounds(sans: string[] | undefined, ply: number, enabled = true): void {
  const prevPlyRef = useRef(ply);
  const primedRef = useRef(false);
  const sansRef = useRef(sans);
  sansRef.current = sans;

  useEffect(() => {
    const moves = sansRef.current;
    if (!enabled || !moves?.length) {
      primedRef.current = false;
      prevPlyRef.current = ply;
      return;
    }

    if (!primedRef.current) {
      primedRef.current = true;
      prevPlyRef.current = ply;
      return;
    }

    if (prevPlyRef.current !== ply && ply >= 0 && moves[ply]) {
      const chess = new Chess();
      let played = null;
      for (let i = 0; i <= ply && i < moves.length; i++) {
        try {
          played = chess.move(moves[i]);
        } catch {
          played = null;
          break;
        }
      }
      if (played) {
        playMoveResultSound(played, {
          check: chess.inCheck(),
          gameOver: chess.isCheckmate() || chess.isStalemate(),
        });
      }
    }

    prevPlyRef.current = ply;
  }, [enabled, ply]);
}
