"use client";

import { useTheme } from "@/components/theme-provider";

export function ThemeToggle({ className = "size-9 text-primary/50 hover:text-primary" }: { className?: string }) {
  const { theme, cycle } = useTheme();
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      aria-label={label}
      onClick={cycle}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 ${className}`}
    >
      {theme === "light" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
      <path d="M5.4 1.6a6.4 6.4 0 1 0 8.7 8.7A5.5 5.5 0 0 1 5.4 1.6Z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" className="mx-auto size-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M3.2 12.8l1.1-1.1M11.7 4.3l1.1-1.1" />
    </svg>
  );
}
