"use client";

import { MateTrainerView } from "@/components/mates/MateTrainerView";
import { useMateTrainer } from "@/hooks/useMateTrainer";
import { VINIRJI_STORM } from "@/lib/mates/vinirjiStorm";
import type { MateTrainerMode } from "@/lib/mates/mateInOne";

const MODES: { id: MateTrainerMode; label: string }[] = [{ id: "storm", label: "Storm" }];

export default function VinirjiStormPage() {
  const trainer = useMateTrainer({
    settingsKey: "vinirjichess.vinirjiStorm.settings",
    progressKey: "vinirjichess.vinirjiStorm.progress",
    defaultMode: "storm",
    modes: ["storm"],
    learn: VINIRJI_STORM,
    storm: VINIRJI_STORM,
  });

  return (
    <MateTrainerView
      trainer={trainer}
      copy={{
        badge: "Vinirji Lab",
        title: "Mate storm",
        intro:
          "A mix of bundled mates in one timed storm. Scores stay on this device.",
        matePhrase: "mate",
        modes: MODES,
        modeCopy: {
          storm: {
            title: "Mixed mates",
            body: "Three minutes. Random boards from the mate sets.",
          },
        },
      }}
    />
  );
}
