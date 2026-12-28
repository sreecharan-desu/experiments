/**
 * Imports "different checkmates.pgn" into the mate trainers:
 *   M1  → appends to mateInOneData.json as the `checkmates` set (used in Mix)
 *   M2  → appends to mateInTwoData.json
 *   M3+ → skipped
 *
 * Source PGN stays local (gitignored). Packed JSON is what ships.
 *
 *   node scripts/import-different-checkmates.mjs
 *   node scripts/import-different-checkmates.mjs "path/to/different checkmates.pgn"
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_PGN = path.join(ROOT, "different checkmates.pgn");
const ONE_OUT = path.join(ROOT, "src/lib/mates/mateInOneData.json");
const TWO_OUT = path.join(ROOT, "src/lib/mates/mateInTwoData.json");

const UCI = /^[a-h][1-8][a-h][1-8][qrbnQRBN]?$/;
const RESULT = /^(1-0|0-1|1\/2-1\/2|\*)$/;

function normalizeUci(uci) {
  if (uci.length === 5) return uci.slice(0, 4) + uci[4].toLowerCase();
  return uci;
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

function sanTokens(chunk) {
  let body = chunk.replace(/\{[^}]*\}/g, " ");
  while (/\([^()]*\)/.test(body)) body = body.replace(/\([^()]*\)/g, " ");
  body = body
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\$\d+/g, " ")
    .replace(/\d+\.(\.\.)?/g, " ");
  return body.split(/\s+/).filter((token) => token && !RESULT.test(token));
}

function moveUci(move) {
  return normalizeUci(`${move.from}${move.to}${move.promotion || ""}`);
}

function playUci(chess, uci) {
  return chess.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci[4] || "q",
  });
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

function lineFromSan(fen, tokens) {
  const chess = new Chess(fen);
  const line = [];
  for (const token of tokens) {
    let move;
    try {
      move = chess.move(token);
    } catch {
      move = null;
    }
    if (!move) return null;
    line.push(moveUci(move));
  }
  return line;
}

function lineIsMate(fen, line) {
  if (!line || line.length !== 3) return false;
  const chess = new Chess(fen);
  for (const uci of line) {
    if (!playUci(chess, uci)) return false;
  }
  return chess.isCheckmate();
}

function recoverMateInTwo(fen, firstUci) {
  const start = new Chess(fen);
  if (!playUci(start, firstUci)) return null;
  if (start.isCheckmate()) return [firstUci];

  for (const opp of start.moves({ verbose: true })) {
    const afterOpp = new Chess(start.fen());
    afterOpp.move(opp);
    for (const mate of afterOpp.moves({ verbose: true })) {
      const end = new Chess(afterOpp.fen());
      end.move(mate);
      if (!end.isCheckmate()) continue;
      return [firstUci, moveUci(opp), moveUci(mate)];
    }
  }
  return null;
}

function mateInOne(fen, chunk, label) {
  const chess = new Chess(fen);
  if (chess.isCheckmate() || chess.isStalemate() || alreadyGivingCheck(chess)) {
    throw new Error(`${label}: starting position is already over`);
  }
  let uci = tquUcis(chunk)[0];
  if (!uci) {
    const san = sanTokens(chunk)[0];
    if (!san) throw new Error(`${label}: no solution`);
    const move = chess.move(san);
    if (!move) throw new Error(`${label}: SAN ${san} is not legal`);
    uci = moveUci(move);
  } else if (!playUci(chess, uci)) {
    throw new Error(`${label}: UCI ${uci} is not legal`);
  }
  if (!chess.isCheckmate()) throw new Error(`${label}: ${uci} is not mate`);
  return [fen, uci];
}

function mateInTwo(fen, chunk, event, label) {
  const chess = new Chess(fen);
  if (chess.isCheckmate() || chess.isStalemate() || alreadyGivingCheck(chess)) {
    throw new Error(`${label}: starting position is already over`);
  }
  const tokens = sanTokens(chunk);
  let line = lineFromSan(fen, tokens);
  if (!lineIsMate(fen, line)) {
    const first = tquUcis(chunk)[0] || line?.[0];
    const healed = first ? recoverMateInTwo(fen, first) : null;
    if (!lineIsMate(fen, healed)) throw new Error(`${label}: no legal mate in two`);
    line = healed;
  }
  return [event || label, fen, line];
}

const source = path.resolve(process.argv[2] || DEFAULT_PGN);
const games = parseGames(readFileSync(source, "utf8"));

const m1 = [];
const m2 = [];
let skippedM3 = 0;
let skippedOther = 0;
const errors = [];

for (let i = 0; i < games.length; i += 1) {
  const chunk = games[i];
  const annotator = header(chunk, "Annotator");
  const fen = header(chunk, "FEN");
  const event = header(chunk, "Event") || String(i + 1);
  const label = `${annotator || "?"} #${i + 1}`;
  if (!fen) {
    errors.push(`${label}: missing FEN`);
    continue;
  }

  const isM1 = /^M1\b/.test(annotator);
  const isM2 = /^M2/.test(annotator);
  const isM3 = /^M3/.test(annotator);
  if (isM3) {
    skippedM3 += 1;
    continue;
  }
  if (!isM1 && !isM2) {
    skippedOther += 1;
    continue;
  }

  try {
    if (isM1) m1.push(mateInOne(fen, chunk, label));
    else m2.push(mateInTwo(fen, chunk, `cb-${event}`, label));
  } catch (err) {
    errors.push(err.message);
  }
}

const oneData = JSON.parse(readFileSync(ONE_OUT, "utf8"));
oneData.checkmates = m1;
writeFileSync(ONE_OUT, `${JSON.stringify(oneData, null, 2)}\n`);

const existingTwo = JSON.parse(readFileSync(TWO_OUT, "utf8"));
const fenSeen = new Set(existingTwo.map((row) => row[1]));
const appendedTwo = [];
for (const row of m2) {
  if (fenSeen.has(row[1])) continue;
  fenSeen.add(row[1]);
  appendedTwo.push(row);
}
const twoData = [...existingTwo, ...appendedTwo];
writeFileSync(TWO_OUT, `${JSON.stringify(twoData, null, 2)}\n`);

console.log(`Mate in one checkmates set: ${m1.length} (wrote ${ONE_OUT}).`);
console.log(
  `Mate in two: kept ${existingTwo.length}, appended ${appendedTwo.length}, skipped ${m2.length - appendedTwo.length} duplicate FENs (wrote ${TWO_OUT}).`,
);
console.log(`Skipped M3+: ${skippedM3}. Other: ${skippedOther}. Skipped invalid: ${errors.length}.`);
if (errors.length) {
  for (const row of errors.slice(0, 20)) console.log(`  ${row}`);
}
