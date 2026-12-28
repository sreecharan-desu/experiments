"use client";

import { MATE_LEARN, MATE_MIX } from "@/lib/mates/mateInOne";
import { useMateTrainer } from "./useMateTrainer";

export type { MateTrainerPhase } from "./useMateTrainer";

export function useMateInOneTrainer() {
  return useMateTrainer({
    settingsKey: "vinirji.mateInOne.settings",
    progressKey: "vinirji.mateInOne.progress",
    defaultMode: "learn",
    modes: ["learn", "mix", "storm"],
    learn: MATE_LEARN,
    mix: MATE_MIX,
    storm: MATE_MIX,
  });
}
