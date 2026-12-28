import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import { playLevel, PLAY_LEVELS } from "@/lib/play/learningPath";
import {
  evaluateMiniGame,
  listIgnoreCheckMoves,
  pickMiniOpponentMove,
  playMiniMove,
} from "@/lib/play/miniGame";
import { computerOpponent } from "@/lib/computerOpponents";

test("pawn race wins on promotion", () => {
  const viewport = { files: 3, ranks: 8 };
  const chess = new Chess("7k/ppP5/8/8/8/8/8/7K w - - 0 1");
  const promoted = playMiniMove(chess, { from: "c7", to: "c8", promotion: "q" }, true);
  assert.ok(promoted);
  const out = evaluateMiniGame(chess, "pawn-race", viewport);
  assert.equal(out?.winner, "w");
});

test("pawn race start FEN matches lane count", () => {
  const level = playLevel("pawn-race");
  assert.ok(level?.mini);
  assert.equal(level.mini.viewport.files, 3);
  assert.match(level.mini.startFen, /^7k\/ppp5\//);
});

test("4x8 capture can move while the hidden king is in check", () => {
  const level = playLevel("mini-4x8");
  assert.ok(level?.mini);
  // White queen on g4 checks the off-board black king — legal chess moves leave the
  // visible a–d board empty of replies; ignore-check must still allow pawn pushes.
  const chess = new Chess("rnbq2k1/pppp4/8/8/6Q1/8/PPPP4/RNB3K1 b - - 1 1");
  assert.ok(chess.inCheck());
  const legalInView = chess
    .moves({ verbose: true })
    .filter((m) => m.from[0] <= "d" && m.to[0] <= "d");
  assert.equal(legalInView.length, 0);

  const ignoreInView = listIgnoreCheckMoves(chess).filter(
    (m) => m.from[0] <= "d" && m.to[0] <= "d",
  );
  assert.ok(ignoreInView.length > 0);

  const played = playMiniMove(chess, { from: "d7", to: "d5" }, true);
  assert.ok(played);
  assert.match(chess.fen(), /^rnbq2k1\/ppp5\/8\/3p4\//);
});

test("4x8 capture bot does not append a fake promotion on captures", () => {
  const fen = "r1bq2k1/ppp5/n2p4/2P5/3P4/8/PP6/RNBQ2K1 b - - 0 10";
  const uci = pickMiniOpponentMove(fen, "capture-all", { files: 4, ranks: 8 });
  assert.ok(uci);
  assert.notEqual(uci.length, 5, `got ${uci} — non-promo captures must be 4-char UCI`);
  const next = new Chess(fen);
  const move = playMiniMove(
    next,
    { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] },
    true,
  );
  assert.ok(move, `bot UCI ${uci} must apply`);
});

test("4x8 capture bot UCI always round-trips through playMiniMove", () => {
  const positions = [
    "rnbq2k1/pppp4/8/8/8/8/PPPP4/RNBQ2K1 w - - 0 1",
    "r1bq2k1/ppp5/n2p4/2P5/3P4/8/PP6/RNBQ2K1 b - - 0 10",
    "rnbq2k1/pppp4/8/8/6Q1/8/PPPP4/RNB3K1 b - - 1 1", // hidden king in check
  ];
  for (const fen of positions) {
    for (let i = 0; i < 8; i++) {
      const uci = pickMiniOpponentMove(fen, "capture-all", { files: 4, ranks: 8 });
      if (!uci) continue;
      assert.ok(uci.length === 4 || uci.length === 5, `bad UCI ${uci}`);
      if (uci.length === 5) {
        assert.match(uci[4], /^[qrbn]$/);
        // Only pawns promote.
        const chess = new Chess(fen);
        assert.equal(chess.get(uci.slice(0, 2))?.type, "p", `promo UCI ${uci} from non-pawn`);
      }
      const next = new Chess(fen);
      const played = playMiniMove(
        next,
        {
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci.length === 5 ? uci[4] : undefined,
        },
        true,
      );
      assert.ok(played, `unplayable bot UCI ${uci} on ${fen}`);
    }
  }
});

test("fake promotion UCI is rejected by playMiniMove", () => {
  const chess = new Chess("r1bq2k1/ppp5/n2p4/2P5/3P4/8/PP6/RNBQ2K1 b - - 0 10");
  assert.equal(playMiniMove(chess, { from: "a6", to: "c5", promotion: "q" }, true), null);
  assert.ok(playMiniMove(chess, { from: "a6", to: "c5" }, true));
});

test("4x8 capture wins when opponent has no pieces in region", () => {
  const level = playLevel("mini-4x8");
  assert.ok(level?.mini);
  const chess = new Chess("7k/8/8/8/8/8/8/RNBQ2K1 w - - 0 1");
  const out = evaluateMiniGame(chess, "capture-all", level.mini.viewport);
  assert.equal(out?.winner, "w");
});

test("5x8 checkmate detects mate", () => {
  const level = playLevel("mini-5x8");
  assert.ok(level?.mini);
  const chess = new Chess("R6k/6pp/8/8/8/8/8/6K1 b - - 1 1");
  assert.ok(chess.isCheckmate());
  const out = evaluateMiniGame(chess, "checkmate", level.mini.viewport);
  assert.equal(out?.winner, "w");
});

test("learning path FENs load in chess.js", () => {
  for (const levelId of ["pawn-race", "mini-4x8", "mini-5x8"]) {
    const cfg = playLevel(levelId);
    assert.ok(cfg?.mini);
    const chess = new Chess(cfg.mini.startFen);
    assert.ok(chess.moves().length > 0, `${levelId} should have legal moves`);
  }
});

test("mini-game levels 1–3 map to learning-path bots", () => {
  const miniLevels = PLAY_LEVELS.filter((level) => level.mini);
  assert.equal(miniLevels.length, 3);
  assert.deepEqual(
    miniLevels.map((level) => computerOpponent(level.level).name),
    ["Mira", "Nova", "Kai"],
  );
});

test("full chess level links to Reed at computer level 4", () => {
  const full = playLevel("full");
  assert.ok(full);
  assert.equal(full.href, "/play/computer?level=4");
  assert.equal(computerOpponent(full.level).name, "Reed");
});
