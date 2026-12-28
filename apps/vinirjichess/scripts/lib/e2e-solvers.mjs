/**
 * Client-side puzzle + lesson solvers for production E2E.
 */
import { Chess } from "chess.js";
import { goalStepIsWinnable } from "@/lib/lessons/goalSolvable";

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function material(chess, color) {
  return chess
    .board()
    .flat()
    .filter((c) => c && c.color === color)
    .reduce((sum, c) => sum + VALUES[c.type], 0);
}

function alreadyGivingCheck(chess) {
  const opponent = chess.turn() === "w" ? "b" : "w";
  const king = chess
    .board()
    .flat()
    .find((c) => c && c.type === "k" && c.color === opponent);
  if (!king) return true;
  try {
    return chess.isAttacked(king.square, chess.turn());
  } catch {
    return true;
  }
}

export function inBoardRegion(sq, boardSize) {
  if (boardSize >= 8) return true;
  return sq.charCodeAt(0) - 97 < boardSize && Number(sq[1]) <= boardSize;
}

function uciMove(chess, uci) {
  return chess.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci[4] || "q",
  });
}

/** Replay a puzzle solution line; same rules as scripts/validate-puzzles.mjs */
export function verifyPuzzleSolution(puzzle) {
  const label = puzzle.puzzleId ?? "puzzle";
  if (!puzzle.fen || !puzzle.solution?.length) {
    return { ok: false, error: `${label}: missing fen or solution` };
  }

  let chess;
  try {
    chess = new Chess(puzzle.fen);
  } catch (err) {
    return { ok: false, error: `${label}: bad FEN — ${err.message}` };
  }

  const solver = chess.turn();
  if (alreadyGivingCheck(chess) || chess.isCheckmate() || chess.isStalemate()) {
    return { ok: false, error: `${label}: start position already over` };
  }

  const before = {
    solver: material(chess, solver),
    opponent: material(chess, solver === "w" ? "b" : "w"),
  };

  if (puzzle.solution.length % 2 === 0 && puzzle.solution.length !== 2) {
    return { ok: false, error: `${label}: solution ends on opponent move` };
  }

  for (let i = 0; i < puzzle.solution.length; i += 1) {
    const uci = puzzle.solution[i];
    const expected = i % 2 === 0 ? solver : solver === "w" ? "b" : "w";
    if (chess.turn() !== expected) {
      return { ok: false, error: `${label}: move ${i + 1} (${uci}) out of turn` };
    }
    try {
      if (!uciMove(chess, uci)) {
        return { ok: false, error: `${label}: move ${i + 1} (${uci}) illegal` };
      }
    } catch {
      return { ok: false, error: `${label}: move ${i + 1} (${uci}) illegal` };
    }
  }

  const mate = chess.isCheckmate();
  const after = {
    solver: material(chess, solver),
    opponent: material(chess, solver === "w" ? "b" : "w"),
  };
  const swing = after.solver - after.opponent - (before.solver - before.opponent);

  if (!mate && swing <= 0) {
    return { ok: false, error: `${label}: line neither mates nor wins material (swing ${swing})` };
  }

  const themes = puzzle.themes ?? [];
  if (themes.some((t) => String(t).toLowerCase().includes("mate")) && !mate) {
    return { ok: false, error: `${label}: tagged mate but line does not mate` };
  }

  return { ok: true, mate, swing };
}

/** Daily tactic uses SAN move list from a starting FEN. */
export function verifyDailyTactic(tactic) {
  if (!tactic?.fen || !Array.isArray(tactic.moves) || !tactic.moves.length) {
    return { ok: false, error: "daily tactic missing fen or moves" };
  }
  let chess;
  try {
    chess = new Chess(tactic.fen);
  } catch (err) {
    return { ok: false, error: `daily bad FEN — ${err.message}` };
  }
  for (let i = 0; i < tactic.moves.length; i += 1) {
    const san = tactic.moves[i];
    try {
      if (!chess.move(san)) {
        return { ok: false, error: `daily move ${i + 1} (${san}) illegal` };
      }
    } catch {
      return { ok: false, error: `daily move ${i + 1} (${san}) illegal` };
    }
  }
  return { ok: true, finalFen: chess.fen() };
}

function applyAnswer(chess, answer) {
  if (/^[a-h][1-8][a-h][1-8]/.test(answer)) {
    return chess.move({
      from: answer.slice(0, 2),
      to: answer.slice(2, 4),
      promotion: answer[4] || "q",
    });
  }
  return chess.move(answer);
}

/**
 * Walk every lesson step the way the browser runner would.
 * Returns whether the lesson is completable without cheating.
 */
export function finishLesson(lesson) {
  let mistakes = 0;

  for (let i = 0; i < lesson.steps.length; i += 1) {
    const step = lesson.steps[i];

    if (step.kind === "explain") continue;

    if (step.kind === "move") {
      let played = false;
      for (const answer of step.answers) {
        const copy = new Chess(step.fen);
        try {
          applyAnswer(copy, answer);
          played = true;
          if (step.reply) copy.move(step.reply);
          break;
        } catch {
          /* try next accepted answer */
        }
      }
      if (!played) {
        return {
          ok: false,
          mistakes,
          error: `step ${i + 1} move: no legal answer in ${step.answers.join(", ")}`,
        };
      }
      continue;
    }

    if (step.kind === "goal") {
      if (!goalStepIsWinnable(step, lesson.boardSize ?? 8)) {
        mistakes += 1;
        return {
          ok: false,
          mistakes,
          error: `step ${i + 1} ${step.goal} goal not winnable`,
        };
      }
    }
  }

  return { ok: true, mistakes, steps: lesson.steps.length };
}
