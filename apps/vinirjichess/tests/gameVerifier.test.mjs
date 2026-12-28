import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import {
  describeEngineLine,
  parseUciMove,
  playStoredMove,
  replayStoredMoves,
  sanitizeStoredMoves,
} from "../src/lib/chessMoves.ts";
import { verifyGame } from "../src/lib/gameVerifier.ts";

test("SAN-only replay still verifies a legal checkmate", () => {
  const game = new Chess();
  for (const san of ["e4", "e5", "Qh5", "Nc6", "Bc4", "Nf6", "Qxf7#"]) {
    game.move(san);
  }
  const moves = game.history({ verbose: true }).map((m) => ({ san: m.san }));
  const result = verifyGame(moves, { result: "white", reason: "Checkmate" });
  assert.equal(result.isValid, true);
  assert.equal(result.actualReason, "Checkmate");
});

test("extra leftover SAN like exd5 fails when replayed from the start", () => {
  const result = verifyGame(
    [{ san: "d3" }, { san: "f6" }, { san: "exd5" }],
    { result: "white", reason: "Checkmate" },
  );
  assert.equal(result.isValid, false);
  assert.match(result.error ?? "", /Illegal move: exd5/);
});

test("coordinate replay saves the real game even if a SAN is wrong", () => {
  const game = new Chess();
  game.move("d3");
  game.move("f6");
  const second = game.move("e4");
  const moves = [
    { san: "d3", from: "d2", to: "d3" },
    { san: "f6", from: "f7", to: "f6" },
    { san: "exd5", from: second.from, to: second.to },
  ];
  const replayed = replayStoredMoves(moves);
  assert.equal(replayed.history().at(-1), "e4");
  const result = verifyGame(moves, { result: "white", reason: "Time out" });
  assert.equal(result.isValid, true);
});

test("Nbd2 from/to verifies after a hint-style knight move", () => {
  const game = new Chess();
  for (const san of ["d4", "Nf6", "Nf3", "e6"]) game.move(san);
  const played = game.move({ from: "b1", to: "d2" });
  assert.equal(played.san, "Nbd2");
  const moves = game.history({ verbose: true }).map((m) => ({
    san: m.san,
    from: m.from,
    to: m.to,
  }));
  const copy = new Chess();
  for (const move of moves) playStoredMove(copy, move);
  assert.equal(copy.history().at(-1), "Nbd2");
});

test("describeEngineLine writes a Lichess-style best-move line", () => {
  const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const white = describeEngineLine(start, ["e2e4", "e7e5", "g1f3"]);
  assert.ok(white);
  assert.equal(white.san, "e4");
  assert.equal(white.line, "1.e4 e5 2.Nf3");

  const afterE4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";
  const black = describeEngineLine(afterE4, ["e7e5", "g1f3"]);
  assert.ok(black);
  assert.equal(black.san, "e5");
  assert.equal(black.line, "1...e5 2.Nf3");
});

test("parseUciMove accepts promotions and rejects junk", () => {
  assert.deepEqual(parseUciMove("e2e4"), { from: "e2", to: "e4" });
  assert.deepEqual(parseUciMove("e7e8q"), { from: "e7", to: "e8", promotion: "q" });
  assert.equal(parseUciMove("(none)"), null);
  assert.equal(parseUciMove("e2e4e4"), null);
  assert.equal(parseUciMove("hint"), null);
});

test("sanitizeStoredMoves keeps legal SAN and drops malformed payloads", () => {
  const ok = sanitizeStoredMoves([
    { san: "O-O-O+", from: "e1", to: "c1" },
    { san: "exd5", from: "e4", to: "d5" },
  ]);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.moves[0].from, "e1");
    assert.equal(ok.moves[1].san, "exd5");
  }

  assert.equal(sanitizeStoredMoves([{ san: "exd5;alert(1)" }]).ok, false);
  assert.equal(sanitizeStoredMoves([{ san: "e4", from: "zz", to: "e4" }]).ok, false);
  assert.equal(sanitizeStoredMoves([]).ok, false);
});

test("timeout claims must name a winner", () => {
  const game = new Chess();
  game.move("e4");
  const moves = [{ san: "e4", from: "e2", to: "e4" }];
  const bad = verifyGame(moves, { result: "draw", reason: "Time out" });
  assert.equal(bad.isValid, false);
  const good = verifyGame(moves, { result: "black", reason: "Time out" });
  assert.equal(good.isValid, true);
});
