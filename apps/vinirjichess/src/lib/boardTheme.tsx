"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type BoardTheme = "slate" | "classic" | "forest" | "ocean" | "wine";

const BOARD_THEME_STORAGE_KEY = "vinirji-board-theme";

export const BOARD_THEMES: { id: BoardTheme; label: string; light: string; dark: string }[] = [
  { id: "slate", label: "Slate", light: "#eeeff2", dark: "#d4d4d8" },
  { id: "classic", label: "Classic brown", light: "#f0d9b5", dark: "#b58863" },
  { id: "forest", label: "Forest green", light: "#dee8de", dark: "#7d9a81" },
  { id: "ocean", label: "Ocean blue", light: "#dee8f2", dark: "#7399b8" },
  { id: "wine", label: "Wine", light: "#ece4e4", dark: "#a67b7b" },
];

function isBoardTheme(value: string | null | undefined): value is BoardTheme {
  return Boolean(value && BOARD_THEMES.some((t) => t.id === value));
}

export function readBoardTheme(): BoardTheme {
  if (typeof window === "undefined") return "classic";
  try {
    const saved = localStorage.getItem(BOARD_THEME_STORAGE_KEY);
    if (isBoardTheme(saved)) return saved;
  } catch {
    /* ignore */
  }
  return "classic";
}

export function persistBoardTheme(theme: BoardTheme) {
  try {
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, theme);
  } catch {
    /* ignore */
  }
}

type BoardThemeContextValue = {
  theme: BoardTheme;
  setTheme: (theme: BoardTheme) => void;
};

const BoardThemeContext = createContext<BoardThemeContextValue | null>(null);

export function BoardThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<BoardTheme>("classic");

  useEffect(() => {
    setThemeState(readBoardTheme());
  }, []);

  useEffect(() => {
    document.body.dataset.boardTheme = theme;
  }, [theme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== BOARD_THEME_STORAGE_KEY) return;
      if (isBoardTheme(event.newValue)) setThemeState(event.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback((next: BoardTheme) => {
    setThemeState(next);
    persistBoardTheme(next);
  }, []);

  return <BoardThemeContext.Provider value={{ theme, setTheme }}>{children}</BoardThemeContext.Provider>;
}

export function useBoardTheme(): BoardThemeContextValue {
  const ctx = useContext(BoardThemeContext);
  if (!ctx) {
    throw new Error("useBoardTheme must be used within BoardThemeProvider");
  }
  return ctx;
}
