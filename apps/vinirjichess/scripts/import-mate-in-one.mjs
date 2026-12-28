/**
 * Rebuilds src/lib/mates/mateInOneData.json from the mate-in-one PGN zip.
 * The zip is local source material and is not shipped.
 *
 *   node scripts/import-mate-in-one.mjs
 *   node scripts/import-mate-in-one.mjs path/to/mateinonepgndatabase.zip
 *   node scripts/import-mate-in-one.mjs path/to/extracted-pgn-dir
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/lib/mates/mateInOneData.json");
const DEFAULT_ZIP = path.join(ROOT, "mateinonepgndatabase.zip");

const FILES = {
  easy: "mate in one easy.pgn",
  polgar: "mate in one polgar mix.pgn",
  tough: "mate in one tough.pgn",
};

const UCI = /^[a-h][1-8][a-h][1-8][qrbnQRBN]?$/;

function normalizeUci(uci) {
  if (uci.length === 5) return uci.slice(0, 4) + uci[4].toLowerCase();
  return uci;
}

function parseGames(pgn) {
  return pgn
    .replace(/^\uFEFF/, "")
    .split(/\n(?=\[Event )/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
}

function header(chunk, name) {
  const match = chunk.match(new RegExp(`\\[${name} "([^"]*)"\\]`));
  return match ? match[1] : "";
}

function tquUcis(chunk) {
  const match = chunk.match(/\[%tqu\s+([^\]]+)\]/);
  if (!match) return [];
  const ucis = [];
  for (const token of match[1].match(/"([^"]*)"/g) ?? []) {
    const value = token.slice(1, -1);
    if (UCI.test(value)) ucis.push(normalizeUci(value));
  }
  return ucis;
}

function firstSan(chunk) {
  const body = chunk
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ");
  return body
    .replace(/\d+\.(\.\.)?/g, " ")
    .split(/\s+/)
    .find((token) => token && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token));
}

function alreadyGivingCheck(chess) {
  const opponent = chess.turn() === "w" ? "b" : "w";
  const king = chess.board().flat().find((cell) => cell && cell.type === "k" && cell.color === opponent);
  if (!king) return true;
  try {
    return chess.isAttacked(king.square, chess.turn());
  } catch {
    return true;
  }
}

function puzzlesFromPgn(pgn, label) {
  const games = parseGames(pgn);
  const puzzles = [];
  for (let i = 0; i < games.length; i += 1) {
    const chunk = games[i];
    const fen = header(chunk, "FEN");
    if (!fen) throw new Error(`${label} #${i + 1}: missing FEN`);
    let chess;
    try {
      chess = new Chess(fen);
    } catch (err) {
      throw new Error(`${label} #${i + 1}: bad FEN — ${err.message}`);
    }
    if (chess.isCheckmate() || chess.isStalemate() || alreadyGivingCheck(chess)) {
      throw new Error(`${label} #${i + 1}: starting position is already over`);
    }

    let uci = tquUcis(chunk)[0];
    if (!uci) {
      const san = firstSan(chunk);
      if (!san) throw new Error(`${label} #${i + 1}: no solution`);
      const move = chess.move(san);
      if (!move) throw new Error(`${label} #${i + 1}: SAN ${san} is not legal`);
      uci = normalizeUci(`${move.from}${move.to}${move.promotion || ""}`);
    } else {
      const move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || "q",
      });
      if (!move) throw new Error(`${label} #${i + 1}: UCI ${uci} is not legal`);
    }
    if (!chess.isCheckmate()) {
      throw new Error(`${label} #${i + 1}: ${uci} is not mate`);
    }
    puzzles.push([fen, uci]);
  }
  return puzzles;
}

function pgnDir(source) {
  if (source.toLowerCase().endsWith(".zip")) {
    const dir = mkdtempSync(path.join(tmpdir(), "mateinone-"));
    execFileSync("unzip", ["-o", "-q", source, "-d", dir]);
    return dir;
  }
  return source;
}

const source = path.resolve(process.argv[2] || DEFAULT_ZIP);
const dir = pgnDir(source);
const names = readdirSync(dir);
for (const file of Object.values(FILES)) {
  if (!names.includes(file)) {
    throw new Error(`Expected ${file} in ${dir}`);
  }
}

const data = {
  easy: puzzlesFromPgn(readFileSync(path.join(dir, FILES.easy), "utf8"), "easy"),
  polgar: puzzlesFromPgn(readFileSync(path.join(dir, FILES.polgar), "utf8"), "polgar"),
  tough: puzzlesFromPgn(readFileSync(path.join(dir, FILES.tough), "utf8"), "tough"),
};

writeFileSync(OUT, `${JSON.stringify(data, null, 2)}\n`);
console.log(
  `Wrote ${OUT} (${data.easy.length} easy, ${data.polgar.length} mix, ${data.tough.length} tough).`,
);
