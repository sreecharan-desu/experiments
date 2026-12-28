"use client";

import { useEffect, useState } from "react";
import {
  THEME_ORDER,
  THEME_STORAGE_KEY,
  applyTheme,
  isThemeMode,
  type ThemeMode,
} from "@/lib/theme";

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>("dark");

  useEffect(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    const initial = isThemeMode(stored) ? stored : "dark";
    setMode(initial);
    applyTheme(initial);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => {
      const current = localStorage.getItem(THEME_STORAGE_KEY);
      if (current === "system" || !isThemeMode(current)) applyTheme("system");
    };
    media.addEventListener("change", onSystem);
    return () => media.removeEventListener("change", onSystem);
  }, []);

  const next = () => {
    const upcoming = THEME_ORDER[(THEME_ORDER.indexOf(mode) + 1) % THEME_ORDER.length];
    setMode(upcoming);
    localStorage.setItem(THEME_STORAGE_KEY, upcoming);
    applyTheme(upcoming);
  };

  const label =
    mode === "light"
      ? "Switch to system theme"
      : mode === "system"
        ? "Switch to dark mode"
        : "Switch to light mode";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={next}
      className="inline-flex size-7 items-center justify-center rounded-full text-primary/30 transition-colors duration-150 hover:text-primary/60"
    >
      {mode === "light" ? <SunIcon /> : mode === "system" ? <SystemIcon /> : <MoonIcon />}
    </button>
  );
}

function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M16 13a6 6 0 0 1-7.5-7.5A7 7 0 1 0 16 17a6.8 6.8 0 0 1 0-4Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SystemIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="4" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 20h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
