"use client";

import { useSyncExternalStore } from "react";

export type PlayerSize = "snug" | "comfortable" | "theater";

const SIZE_KEY = "hx-player-size";
const SIZE_EVENT = "hx-player-size";
const LAST_SIZE_KEY = "hx-player-size-last";
const SIDEBAR_KEY = "hx-learn-sidebar";
const SIDEBAR_EVENT = "hx-learn-sidebar";

/** Keeps a 16:9 player inside the viewport so theater controls stay on screen. */
export const THEATER_FIT =
  "mx-auto w-full max-w-[min(100%,calc((100dvh-10.5rem)*16/9))]";

export const PLAYER_SIZES: { id: PlayerSize; label: string }[] = [
  { id: "snug", label: "Small" },
  { id: "comfortable", label: "Comfortable" },
  { id: "theater", label: "Theater" },
];

function parseSize(raw: string | null): PlayerSize {
  if (raw === "comfortable") return "comfortable";
  if (raw === "theater") return "theater";
  return "snug";
}

function subscribeSize(onChange: () => void) {
  window.addEventListener(SIZE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SIZE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSize(): PlayerSize {
  return parseSize(window.localStorage.getItem(SIZE_KEY));
}

export function setPlayerSize(next: PlayerSize) {
  const current = readSize();
  if (current !== "theater" && next === "theater") {
    window.localStorage.setItem(LAST_SIZE_KEY, current);
  }
  window.localStorage.setItem(SIZE_KEY, next);
  window.dispatchEvent(new Event(SIZE_EVENT));
}

export function toggleTheater() {
  if (readSize() === "theater") {
    const last = parseSize(window.localStorage.getItem(LAST_SIZE_KEY));
    setPlayerSize(last === "theater" ? "snug" : last);
    return;
  }
  setPlayerSize("theater");
}

export function usePlayerSize() {
  const size = useSyncExternalStore<PlayerSize>(subscribeSize, readSize, () => "snug");
  return [size, setPlayerSize] as const;
}

function subscribeSidebar(onChange: () => void) {
  window.addEventListener(SIDEBAR_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSidebarOpen(): boolean {
  return window.localStorage.getItem(SIDEBAR_KEY) !== "hidden";
}

export function setLessonSidebarOpen(open: boolean) {
  window.localStorage.setItem(SIDEBAR_KEY, open ? "open" : "hidden");
  window.dispatchEvent(new Event(SIDEBAR_EVENT));
}

export function useLessonSidebar() {
  const open = useSyncExternalStore(subscribeSidebar, readSidebarOpen, () => true);
  return [open, setLessonSidebarOpen] as const;
}
