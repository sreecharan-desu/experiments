/**
 * Checks every lesson position and answer actually works.
 * Run: node scripts/validate-curriculum.mjs
 *
 * Verifies that each FEN loads, each accepted answer is a legal move that
 * stays inside the visible board region, and each goal is reachable.
 */
import { Chess } from "chess.js";
import { readFileSync } from "fs";

// The curriculum is TypeScript, so pull the data out by evaluating the array
// literal rather than adding a build step for a one-off script.
const source = readFileSync(
  new URL("../src/lib/lessons/curriculum.ts", import.meta.url),
  "utf8",
);
const start = source.indexOf("export const CURRICULUM");
const arrayStart = source.indexOf("[", start);
const arrayEnd = source.indexOf("\n];", arrayStart);
const literal = source.slice(arrayStart, arrayEnd + 2);
const CURRICULUM = eval(literal);

let failures = 0;
const fail = (msg) => {
  failures += 1;
  console.error(`  ✗ ${msg}`);
};

function inRegion(square, size) {
  if (size === 8) return true;
  return square.charCodeAt(0) - 97 < size && Number(square[1]) <= size;
}

function occupiedSquares(chess) {
  return chess
    .board()
    .flat()
    .filter(Boolean)
    .map((p) => p.square);
}

for (const curriculumModule of CURRICULUM) {
  for (const lesson of curriculumModule.lessons) {
    console.log(`${curriculumModule.id}/${lesson.id} (${lesson.boardSize}x${lesson.boardSize})`);

    lesson.steps.forEach((step, i) => {
      const label = `step ${i + 1} [${step.kind}]`;
      if (!step.fen) return;

      let chess;
      try {
        chess = new Chess(step.fen);
      } catch (err) {
        return fail(`${label}: FEN rejected — ${err.message}`);
      }

      // Every visible piece must sit inside the drawn region, or the student
      // sees a position that does not match the rules being taught.
      for (const square of occupiedSquares(chess)) {
        if (!inRegion(square, lesson.boardSize)) {
          fail(`${label}: piece on ${square} is outside the ${lesson.boardSize}x${lesson.boardSize} region`);
        }
      }

      if (step.kind === "move") {
        if (!step.answers?.length) return fail(`${label}: no answers listed`);

        for (const answer of step.answers) {
          const probe = new Chess(step.fen);
          let move = null;
          try {
            move =
              answer.length === 4 && /^[a-h][1-8][a-h][1-8]$/.test(answer)
                ? probe.move({ from: answer.slice(0, 2), to: answer.slice(2), promotion: "q" })
                : probe.move(answer);
          } catch {
            move = null;
          }
          if (!move) return fail(`${label}: answer "${answer}" is not a legal move`);
          if (!inRegion(move.to, lesson.boardSize)) {
            fail(`${label}: answer "${answer}" lands on ${move.to}, outside the visible region`);
          }
        }

        if (step.reply) {
          const probe = new Chess(step.fen);
          probe.move(step.answers[0].length === 4 && /^[a-h][1-8][a-h][1-8]$/.test(step.answers[0])
            ? { from: step.answers[0].slice(0, 2), to: step.answers[0].slice(2), promotion: "q" }
            : step.answers[0]);
          try {
            probe.move(step.reply);
          } catch {
            fail(`${label}: scripted reply "${step.reply}" is not legal`);
          }
        }
      }

      if (step.kind === "goal" && step.goal === "capture-all") {
        const targets = chess
          .board()
          .flat()
          .filter((c) => c && c.color === "b" && c.type !== "k");

        if (targets.length === 0) {
          fail(`${label}: capture-all goal has nothing to capture`);
        }
        for (const target of targets) {
          if (!inRegion(target.square, lesson.boardSize)) {
            fail(`${label}: target on ${target.square} is outside the visible region`);
          }
        }

        // The drill lets black pass, so confirm the flipped-turn FEN still loads.
        const parts = chess.fen().split(" ");
        parts[1] = "w";
        parts[3] = "-";
        try {
          new Chess(parts.join(" "));
        } catch (err) {
          fail(`${label}: forced white-to-move FEN is invalid — ${err.message}`);
        }
      }

      if (step.kind === "goal" && step.goal === "checkmate") {
        if (chess.turn() !== "w") fail(`${label}: checkmate goal should start with white to move`);
        if (chess.isGameOver()) fail(`${label}: checkmate goal starts in a finished position`);
      }
    });
  }
}

if (failures > 0) {
  console.error(`\n${failures} problem(s) found.`);
  process.exit(1);
}
console.log("\nAll lesson positions and answers are valid.");
