export const COORD_FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
export const COORD_RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

export type CoordFile = (typeof COORD_FILES)[number];
export type CoordRank = (typeof COORD_RANKS)[number];
export type SquareName = `${CoordFile}${CoordRank}`;

export type CoordMode = "findSquare" | "nameSquare";
export type CoordTimeControl = "thirtySeconds" | "untimed";
export type CoordColorChoice = "white" | "black" | "random";
export type BoardOrientation = "white" | "black";

export const COORD_DURATION_MS = 30_000;
export const COORD_START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function isSquareName(value: string): value is SquareName {
  return /^[a-h][1-8]$/.test(value);
}

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))]!;
}

/**
 * Next square for the trainer. Matches Lichess: never the same square twice,
 * and randomly keep either the file or the rank from the previous prompt.
 */
export function nextSquare(
  previous: string,
  rng: () => number = Math.random,
  files: readonly string[] = COORD_FILES,
  ranks: readonly string[] = COORD_RANKS,
): SquareName {
  const changeFile = rng() < 0.5;
  let nextFiles = [...files];
  let nextRanks = [...ranks];
  if (previous && changeFile && nextFiles.length > 1) {
    nextFiles = nextFiles.filter((file) => file !== previous[0]);
  }
  if (previous && !changeFile && nextRanks.length > 1) {
    nextRanks = nextRanks.filter((rank) => rank !== previous[1]);
  }
  const file = pick(nextFiles, rng);
  const rank = pick(nextRanks, rng);
  return `${file}${rank}` as SquareName;
}

export function orientationFromChoice(
  choice: CoordColorChoice,
  rng: () => number = Math.random,
): BoardOrientation {
  if (choice === "random") return rng() < 0.5 ? "white" : "black";
  return choice;
}

export type CoordInputResult =
  | { kind: "keep"; value: string }
  | { kind: "correct" }
  | { kind: "wrong" };

/** Normalize typed / button input the way Lichess name-square mode does. */
export function applyCoordInput(raw: string, target: string): CoordInputResult {
  const value = raw.toLowerCase().replace(/[^a-h1-8]/g, "");
  if (value.length <= 1) {
    return { kind: "keep", value: value.replace(/[^a-h]/g, "") };
  }
  const pair = value.slice(0, 2);
  if (pair === target) return { kind: "correct" };
  if (!isSquareName(pair)) {
    const next = pair[1] ?? "";
    return { kind: "keep", value: /[a-h]/.test(next) ? next : "" };
  }
  return { kind: "wrong" };
}

export function formatCoordClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `0:${String(total).padStart(2, "0")}`;
}

export function elapsedBarPercent(timeLeft: number, duration = COORD_DURATION_MS): number {
  if (duration <= 0) return 0;
  return Math.min(100, Math.max(0, 100 * (1 - timeLeft / duration)));
}
