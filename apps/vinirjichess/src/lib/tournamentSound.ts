"use client";

/**
 * Pairing / round cues for tournament events.
 * No looping ambient sound — cues fire only on discrete events
 * (board assigned, round starts, new pairing) following the same
 * model as chess.com and Lichess: silence between events, a short
 * notification sound on each one.
 */
import { playSound, unlockAudio, type ChessSound } from "@/lib/moveSound";

export type TournamentCue = "pair" | "round" | "board";

const CUE_SOUND: Record<TournamentCue, ChessSound> = {
  pair: "pair",
  round: "nudge",
  board: "start",
};

export function playTournamentCue(name: TournamentCue) {
  unlockAudio();
  playSound(CUE_SOUND[name]);
}
