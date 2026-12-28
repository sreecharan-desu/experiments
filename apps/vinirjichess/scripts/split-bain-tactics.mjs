/**
 * Splits "bain chess tactics.pgn" into one PGN per Event theme.
 * Also writes a packed JSON index for optional Dynamo seeding.
 *
 *   node scripts/split-bain-tactics.mjs
 *   node scripts/split-bain-tactics.mjs "path/to/bain chess tactics.pgn"
 *
 * Outputs (gitignored under /*.pgn and /bain-tactics/):
 *   bain-tactics/<slug>.pgn
 *   bain-tactics/index.json   — theme → { file, count, themes }
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_PGN = path.join(ROOT, "bain chess tactics.pgn");
const OUT_DIR = path.join(ROOT, "bain-tactics");

/** Map Bain Event titles → Lichess-style theme tags used by the puzzle app. */
const EVENT_THEMES = {
  Pins: ["pin"],
  "Back Rank Combinations": ["backRankMate", "mate"],
  "Knight Forks": ["fork", "knightFork"],
  "Double Attacks": ["fork", "doubleAttack"],
  "Discovered Checks": ["discoveredCheck", "discoveredAttack"],
  "Double Checks": ["doubleCheck", "discoveredCheck"],
  "Discovered Attacks": ["discoveredAttack"],
  Skewers: ["skewer"],
  "Double Threats": ["fork"],
  "Promoting Pawns": ["advancedPawn", "promotion"],
  "Removing the Guard": ["deflection", "clearance"],
  "Perpetual Check": ["perpetualCheck", "equality"],
  Quizzes: ["mix"],
  Stalemate: ["stalemate"],
  Zugzwang: ["zugzwang"],
};

function slugify(event) {
  return event
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseGames(pgn) {
  return pgn
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split(/\n(?=\[Event )/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
}

function header(chunk, name) {
  const match = chunk.match(new RegExp(`\\[${name} "([^"]*)"\\]`));
  return match ? match[1] : "";
}

const source = path.resolve(process.argv[2] || DEFAULT_PGN);
const games = parseGames(readFileSync(source, "utf8"));
const byEvent = new Map();

for (const chunk of games) {
  const event = header(chunk, "Event") || "Unknown";
  if (!byEvent.has(event)) byEvent.set(event, []);
  byEvent.get(event).push(chunk);
}

mkdirSync(OUT_DIR, { recursive: true });

const index = [];
for (const [event, chunks] of [...byEvent.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const slug = slugify(event);
  const file = `${slug}.pgn`;
  writeFileSync(path.join(OUT_DIR, file), `${chunks.join("\n\n")}\n`);
  index.push({
    event,
    slug,
    file,
    count: chunks.length,
    themes: EVENT_THEMES[event] ?? ["mix"],
  });
  console.log(`  ${file}: ${chunks.length} (${event})`);
}

writeFileSync(path.join(OUT_DIR, "index.json"), `${JSON.stringify(index, null, 2)}\n`);
console.log(`\nWrote ${index.length} theme files + index.json → ${OUT_DIR}`);
console.log(
  "Note: there is no per-theme lab trainer yet; use these PGNs as source, or seed Dynamo with scripts/seed-bain-tactics.mjs.",
);
