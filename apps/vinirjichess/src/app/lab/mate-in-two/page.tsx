"use client";

import { MateTrainerView } from "@/components/mates/MateTrainerView";
import { useMateTrainer } from "@/hooks/useMateTrainer";
import { MATE_TWO } from "@/lib/mates/mateInTwo";
import type { MateTrainerMode } from "@/lib/mates/mateInOne";

const MODES: { id: MateTrainerMode; label: string }[] = [
  { id: "learn", label: "Learn" },
  { id: "storm", label: "Storm" },
];

export default function MateInTwoPage() {
  const trainer = useMateTrainer({
    settingsKey: "vinirji.mateInTwo.settings",
    progressKey: "vinirji.mateInTwo.progress",
    defaultMode: "learn",
    modes: ["learn", "storm"],
    learn: MATE_TWO,
    storm: MATE_TWO,
  });
  return (
    <MateTrainerView
      trainer={trainer}
      copy={{
        badge: "Mate in two",
        title: "Mate in two",
        intro:
          "Every puzzle is mate in two. Play the first move, the other side replies, then finish with mate. Storm is a random three-minute run of this set.",
        matePhrase: "mate in two",
        modes: MODES,
        modeCopy: {
          learn: {
            title: "File order",
            body: "Work through the set from the first board to the last. Any move that mates is accepted, even if it mates a move early.",
          },
          storm: {
            title: "Mate in two puzzle storm",
            body: "Three minutes. Random mate-in-two puzzles. A miss costs ten seconds; five in a row gives ten seconds back.",
          },
        },
      }}
    />
  );
}
