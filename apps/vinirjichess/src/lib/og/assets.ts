import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

export const OG_INK = "#171717";
export const OG_GOLD = "#d9d10b";
export const OG_PAPER = "#f4f1c2";
export const OG_MUTED = "#5a5628";
export const OG_SURFACE = "#fffce8";

export function readProjectFile(relative: string) {
  return readFileSync(join(process.cwd(), relative));
}

export function pngDataUrl(relative: string) {
  return `data:image/png;base64,${readProjectFile(relative).toString("base64")}`;
}

/** Landing hero art when deployed; mascot fallback for local/dev without the png. */
export function heroImageSrc() {
  const heroPath = join(process.cwd(), "public/home-hero.png");
  if (existsSync(heroPath)) {
    return pngDataUrl("public/home-hero.png");
  }
  return pngDataUrl("public/mark.svg");
}

export function logoSrc() {
  return pngDataUrl("public/logo.png");
}

export function ogFonts() {
  return [
    {
      name: "Newsreader",
      data: readProjectFile("src/app/og-fonts/Newsreader-500.ttf"),
      weight: 500 as const,
      style: "normal" as const,
    },
    {
      name: "Newsreader",
      data: readProjectFile("src/app/og-fonts/Newsreader-400-italic.ttf"),
      weight: 400 as const,
      style: "italic" as const,
    },
    {
      name: "DM Sans",
      data: readProjectFile("src/app/og-fonts/DMSans-400.ttf"),
      weight: 400 as const,
      style: "normal" as const,
    },
    {
      name: "DM Sans",
      data: readProjectFile("src/app/og-fonts/DMSans-500.ttf"),
      weight: 500 as const,
      style: "normal" as const,
    },
  ];
}

export function clipText(value: string, max: number) {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}
