/** Shared “auto-advance after a correct step” preference (lessons, mates, puzzle runs). */
export const JUMP_AHEAD_KEY = "vinirji.jumpAhead";
const LEGACY_LESSON_KEY = "abc-lesson-auto-next";

export function readJumpAhead(defaultOn = true): boolean {
  if (typeof window === "undefined") return defaultOn;
  try {
    const current = window.localStorage.getItem(JUMP_AHEAD_KEY);
    if (current !== null) return current !== "0";
    const legacy = window.localStorage.getItem(LEGACY_LESSON_KEY);
    if (legacy !== null) return legacy !== "0";
  } catch {
    /* private mode */
  }
  return defaultOn;
}

export function writeJumpAhead(on: boolean) {
  if (typeof window === "undefined") return;
  try {
    const value = on ? "1" : "0";
    window.localStorage.setItem(JUMP_AHEAD_KEY, value);
    window.localStorage.setItem(LEGACY_LESSON_KEY, value);
  } catch {
    /* private mode */
  }
}
