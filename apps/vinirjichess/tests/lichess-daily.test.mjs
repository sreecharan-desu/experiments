import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";

function uciLineToSans(fen, ucis) {
  const chess = new Chess(fen);
  const sans = [];
  for (const uci of ucis) {
    try {
      const move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || undefined,
      });
      if (!move) break;
      sans.push(move.san);
    } catch {
      break;
    }
  }
  return sans;
}

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

test("uciLineToSans turns a daily-puzzle UCI line into ReplayBoard SANs", () => {
  assert.deepEqual(uciLineToSans(START, ["e2e4", "e7e5", "g1f3"]), ["e4", "e5", "Nf3"]);
});

test("empty or illegal UCI yields no moves so Legal’s mate can stay up", () => {
  assert.deepEqual(uciLineToSans(START, []), []);
  assert.deepEqual(uciLineToSans(START, ["a2a5"]), []);
});
