"use client";

import { MateTrainerView } from "@/components/mates/MateTrainerView";
import { useMateInOneTrainer } from "@/hooks/useMateInOneTrainer";
import type { MateTrainerMode } from "@/lib/mates/mateInOne";

const MODES: { id: MateTrainerMode; label: string }[] = [
  { id: "learn", label: "Learn" },
  { id: "mix", label: "Mix" },
  { id: "storm", label: "Storm" },
];

export default function MateInOnePage() {
  const trainer = useMateInOneTrainer();
  return (
    <MateTrainerView
      trainer={trainer}
      copy={{
        badge: "Mate in one",
        title: "Mate in one",
        intro:
          "Every puzzle is mate in one move. Learn them in order, play the mixed set (including ChessBase checkmates), or storm random mates from the mix.",
        matePhrase: "mate in one",
        modes: MODES,
        modeCopy: {
          learn: {
            title: "Easy to hard",
            body: "One mate in one move at a time. The set starts with the easy mates and finishes on the tough ones.",
          },
          mix: {
            title: "Mixed mates",
            body: "The same mates in a mixed order: a few easy ones, a stretch of mixed puzzles, the rest of the easy set, the rest of the mix, every tough mate, then the ChessBase checkmate one-movers.",
          },
          storm: {
            title: "Mate in one puzzle storm",
            body: "Three minutes. Random mates from the mixed set. A miss costs ten seconds; five in a row gives ten seconds back.",
          },
        },
      }}
    />
  );
}
