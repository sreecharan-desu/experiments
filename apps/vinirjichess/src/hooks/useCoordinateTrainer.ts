"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playSound, unlockAudio } from "@/lib/moveSound";
import {
  applyCoordInput,
  COORD_DURATION_MS,
  nextSquare,
  orientationFromChoice,
  type BoardOrientation,
  type CoordColorChoice,
  type CoordMode,
  type CoordTimeControl,
  type SquareName,
} from "@/lib/coordinates";

export type TrainerPhase = "idle" | "playing" | "done";

const SETTINGS_KEY = "vinirji.coordinates.settings";
const BEST_KEY = "vinirji.coordinates.best";

type Settings = {
  mode: CoordMode;
  timeControl: CoordTimeControl;
  colorChoice: CoordColorChoice;
  showCoordinates: boolean;
  showPieces: boolean;
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

function bestStorageKey(mode: CoordMode, orientation: BoardOrientation) {
  return `${mode}:${orientation}`;
}

const DEFAULT_SETTINGS: Settings = {
  mode: "findSquare",
  timeControl: "thirtySeconds",
  colorChoice: "white",
  showCoordinates: true,
  showPieces: true,
};

export function useCoordinateTrainer() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<TrainerPhase>("idle");
  const [orientation, setOrientation] = useState<BoardOrientation>("white");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [timeLeft, setTimeLeft] = useState(COORD_DURATION_MS);
  const [clockStarted, setClockStarted] = useState(false);
  const [current, setCurrent] = useState<SquareName | "">("");
  const [next, setNext] = useState<SquareName | "">("");
  const [wrong, setWrong] = useState(false);
  const [typed, setTyped] = useState("");
  const startedAt = useRef(0);
  const clockStartedRef = useRef(false);
  const wrongTimer = useRef<number | null>(null);
  const currentRef = useRef<SquareName | "">("");
  const nextRef = useRef<SquareName | "">("");
  const scoreRef = useRef(0);

  useEffect(() => {
    const stored = readJson(SETTINGS_KEY, DEFAULT_SETTINGS);
    const hash = window.location.hash.replace("#", "");
    if (hash === "name") stored.mode = "nameSquare";
    if (hash === "find") stored.mode = "findSquare";
    setSettings(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    const hash = settings.mode === "nameSquare" ? "name" : "find";
    if (window.location.hash.replace("#", "") !== hash) {
      window.history.replaceState(null, "", `${window.location.pathname}#${hash}`);
    }
  }, [hydrated, settings]);

  useEffect(() => {
    currentRef.current = current;
    nextRef.current = next;
  }, [current, next]);

  const loadBest = useCallback((mode: CoordMode, color: BoardOrientation) => {
    const all = readJson<Record<string, number>>(BEST_KEY, {});
    setBest(all[bestStorageKey(mode, color)] ?? 0);
  }, []);

  const saveBest = useCallback((mode: CoordMode, color: BoardOrientation, value: number) => {
    const all = readJson<Record<string, number>>(BEST_KEY, {});
    const key = bestStorageKey(mode, color);
    const nextBest = Math.max(all[key] ?? 0, value);
    all[key] = nextBest;
    window.localStorage.setItem(BEST_KEY, JSON.stringify(all));
    setBest(nextBest);
  }, []);

  const patch = useCallback((partial: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const flashWrong = useCallback(() => {
    if (wrongTimer.current) window.clearTimeout(wrongTimer.current);
    setWrong(true);
    playSound("illegal");
    wrongTimer.current = window.setTimeout(() => {
      setWrong(false);
      wrongTimer.current = null;
    }, 420);
  }, []);

  const advance = useCallback(() => {
    const upcoming = nextRef.current || nextSquare("");
    const following = nextSquare(upcoming);
    currentRef.current = upcoming;
    nextRef.current = following;
    setCurrent(upcoming);
    setNext(following);
    setTyped("");
    setWrong(false);
  }, []);

  const startClockIfNeeded = useCallback(() => {
    if (clockStartedRef.current || settings.timeControl === "untimed") return;
    clockStartedRef.current = true;
    setClockStarted(true);
    startedAt.current = Date.now();
  }, [settings.timeControl]);

  const start = useCallback(() => {
    unlockAudio();
    const color = orientationFromChoice(settings.colorChoice);
    setOrientation(color);
    loadBest(settings.mode, color);
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(COORD_DURATION_MS);
    clockStartedRef.current = false;
    setClockStarted(false);
    setPhase("playing");
    setTyped("");
    setWrong(false);
    const first = nextSquare("");
    const second = nextSquare(first);
    currentRef.current = first;
    nextRef.current = second;
    setCurrent(first);
    setNext(second);
    playSound("start");
  }, [loadBest, settings.colorChoice, settings.mode]);

  const finish = useCallback(() => {
    if (phase !== "playing") return;
    setPhase("done");
    setTimeLeft(0);
    playSound("end");
    saveBest(settings.mode, orientation, scoreRef.current);
  }, [orientation, phase, saveBest, settings.mode]);

  useEffect(() => {
    if (phase !== "playing" || settings.timeControl === "untimed" || !clockStarted) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, COORD_DURATION_MS - (Date.now() - startedAt.current));
      setTimeLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        setPhase("done");
        playSound("end");
        saveBest(settings.mode, orientation, scoreRef.current);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [clockStarted, orientation, phase, saveBest, settings.mode, settings.timeControl]);

  const onCorrect = useCallback(() => {
    scoreRef.current += 1;
    setScore(scoreRef.current);
    playSound("move");
    advance();
  }, [advance]);

  const clickSquare = useCallback(
    (square: string) => {
      if (phase !== "playing" || settings.mode !== "findSquare") return;
      startClockIfNeeded();
      if (square === currentRef.current) onCorrect();
      else flashWrong();
    },
    [flashWrong, onCorrect, phase, settings.mode, startClockIfNeeded],
  );

  const typeCoord = useCallback(
    (raw: string) => {
      if (phase !== "playing" || settings.mode !== "nameSquare") {
        setTyped("");
        return;
      }
      startClockIfNeeded();
      const result = applyCoordInput(raw, currentRef.current);
      if (result.kind === "correct") onCorrect();
      else if (result.kind === "wrong") {
        setTyped("");
        flashWrong();
      } else {
        setTyped(result.value);
      }
    },
    [flashWrong, onCorrect, phase, settings.mode, startClockIfNeeded],
  );

  const appendCoordChar = useCallback(
    (ch: string) => {
      typeCoord(`${typed}${ch}`);
    },
    [typeCoord, typed],
  );

  useEffect(() => {
    return () => {
      if (wrongTimer.current) window.clearTimeout(wrongTimer.current);
    };
  }, []);

  return {
    ...settings,
    phase,
    orientation,
    score,
    best,
    timeLeft,
    clockStarted,
    current,
    next,
    wrong,
    typed,
    setMode: (mode: CoordMode) => patch({ mode }),
    setTimeControl: (timeControl: CoordTimeControl) => patch({ timeControl }),
    setColorChoice: (colorChoice: CoordColorChoice) => patch({ colorChoice }),
    setShowCoordinates: (showCoordinates: boolean) => patch({ showCoordinates }),
    setShowPieces: (showPieces: boolean) => patch({ showPieces }),
    start,
    finish,
    clickSquare,
    typeCoord,
    appendCoordChar,
  };
}
