/**
 * Checks the bundled starter puzzles.
 * Run: node scripts/validate-puzzles.mjs
 *
 * Every solution line must be legal from the given FEN, must alternate
 * solver / opponent correctly, and must end with the solver either
 * delivering mate or coming out ahead on material.
 */
import { Chess } from "chess.js";
import { readFileSync } from "fs";

const source = readFileSync(
  new URL("../src/lib/puzzles/starterPuzzles.ts", import.meta.url),
  "utf8",
);
const start = source.indexOf("export const STARTER_PUZZLES");
const arrayStart = source.indexOf("[", start);
const arrayEnd = source.indexOf("\n];", arrayStart);
const PUZZLES = eval(source.slice(arrayStart, arrayEnd + 2));

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function material(chess, color) {
  return chess
    .board()
    .flat()
    .filter((c) => c && c.color === color)
    .reduce((sum, c) => sum + VALUES[c.type], 0);
}

let failures = 0;
const seen = new Set();

for (const puzzle of PUZZLES) {
  const label = puzzle.puzzleId;

  if (seen.has(label)) {
    failures += 1;
    console.error(`✗ ${label}: duplicate id`);
  }
  seen.add(label);

  let chess;
  try {
    chess = new Chess(puzzle.fen);
  } catch (err) {
    failures += 1;
    console.error(`✗ ${label}: FEN rejected — ${err.message}`);
    continue;
  }

  const solver = chess.turn();
  const before = { solver: material(chess, solver), opponent: material(chess, solver === "w" ? "b" : "w") };

  const oppKing = chess.board().flat().find((c) => c && c.type === "k" && c.color !== solver);
  if (!oppKing) {
    failures += 1;
    console.error(`✗ ${label}: missing opponent king`);
    continue;
  }
  if (chess.isAttacked(oppKing.square, solver)) {
    failures += 1;
    console.error(`✗ ${label}: opponent is already in check — the solver must not move from a won/illegal FEN`);
    continue;
  }
  if (chess.isCheckmate() || chess.isStalemate()) {
    failures += 1;
    console.error(`✗ ${label}: starting position is already over`);
    continue;
  }

  if (puzzle.solution.length === 0) {
    failures += 1;
    console.error(`✗ ${label}: empty solution`);
    continue;
  }
  // An even-length line ends on the opponent's move. That is only meaningful
  // for a capture-recapture pair, where the point is the material balance.
  if (puzzle.solution.length % 2 === 0 && puzzle.solution.length !== 2) {
    failures += 1;
    console.error(`✗ ${label}: solution ends on the opponent's move`);
  }

  let bad = false;
  puzzle.solution.forEach((uci, i) => {
    if (bad) return;
    const expected = i % 2 === 0 ? solver : solver === "w" ? "b" : "w";
    if (chess.turn() !== expected) {
      failures += 1;
      bad = true;
      return console.error(`✗ ${label}: move ${i + 1} (${uci}) is out of turn`);
    }
    let move;
    try {
      move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" });
    } catch {
      move = null;
    }
    if (!move) {
      failures += 1;
      bad = true;
      console.error(`✗ ${label}: move ${i + 1} (${uci}) is not legal`);
    }
  });

  if (bad) continue;

  const mate = chess.isCheckmate();
  const after = { solver: material(chess, solver), opponent: material(chess, solver === "w" ? "b" : "w") };
  const swing = after.solver - after.opponent - (before.solver - before.opponent);

  if (!mate && swing <= 0) {
    failures += 1;
    console.error(
      `✗ ${label}: line neither mates nor wins material (swing ${swing}) — themes ${puzzle.themes.join(", ")}`,
    );
    continue;
  }

  const claimsMate = puzzle.themes.some((t) => t.toLowerCase().includes("mate"));
  if (claimsMate && !mate) {
    failures += 1;
    console.error(`✗ ${label}: tagged as mate but the line does not end in checkmate`);
    continue;
  }

  console.log(`✓ ${label} — ${mate ? "checkmate" : `wins ${swing} point(s)`}`);
}

if (failures > 0) {
  console.error(`\n${failures} problem(s) found in ${PUZZLES.length} puzzles.`);
  process.exit(1);
}
console.log(`\nAll ${PUZZLES.length} starter puzzles are valid.`);
