"use client";

import { createContext, useContext, useMemo, useRef, type ReactNode } from "react";

export type PlayerControls = {
  seek: (seconds: number) => void;
  getTime: () => number;
};

type PlayerBridge = {
  register: (controls: PlayerControls | null) => void;
  seek: (seconds: number) => void;
  getTime: () => number;
};

const PlayerContext = createContext<PlayerBridge | null>(null);

/**
 * Lets the comment thread drive the player without either side importing the
 * other: the player registers its controls, comments call seek/getTime.
 */
export function LessonPlayerProvider({ children }: { children: ReactNode }) {
  const controls = useRef<PlayerControls | null>(null);

  const value = useMemo<PlayerBridge>(
    () => ({
      register: (next) => {
        controls.current = next;
      },
      seek: (seconds) => controls.current?.seek(seconds),
      getTime: () => controls.current?.getTime() ?? 0,
    }),
    [],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function useLessonPlayer() {
  return useContext(PlayerContext);
}
