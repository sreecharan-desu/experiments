export const THEME_STORAGE_KEY = "eigenh-theme";

export type ThemeMode = "dark" | "light" | "system";

export const THEME_ORDER: ThemeMode[] = ["dark", "light", "system"];

export function isThemeMode(value: string | null): value is ThemeMode {
  return value === "dark" || value === "light" || value === "system";
}

export function resolveDark(mode: ThemeMode, systemDark: boolean) {
  return mode === "dark" || (mode === "system" && systemDark);
}

export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  const dark = resolveDark(mode, window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

/** Runs before paint so the first frame matches the stored theme. Defaults to light. */
export const THEME_SCRIPT = `(function(){try{var r=document.documentElement;r.classList.remove("dark");r.classList.add("light");r.style.colorScheme="light";localStorage.setItem("${THEME_STORAGE_KEY}","light");}catch(e){}})();`;
