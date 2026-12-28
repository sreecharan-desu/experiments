/**
 * Rebuilds src/lib/mates/mateInTwoData.json from the local mate-in-two PGN.
 * The PGN is source material and is not shipped (see .gitignore).
 *
 *   node scripts/import-mate-in-two.mjs
 *   node scripts/import-mate-in-two.mjs "path/to/mate in two.pgn"
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/lib/mates/mateInTwoData.json");
const DEFAULT_PGN = path.join(ROOT, "mate in two.pgn");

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

function tquFirstUci(chunk) {
  const match = chunk.match(/\[%tqu\s+([^\]]+)\]/);
  if (!match) return "";
  for (const token of match[1].match(/"([^"]*)"/g) ?? []) {
    const value = token.slice(1, -1);
    if (UCI.test(value)) return normalizeUci(value);
  }
  return "";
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
    const move = playUci(chess, uci);
    if (!move) return false;
  }
  return chess.isCheckmate();
}

/** After a known first move, find any 3-ply mate (solver, opponent, solver). */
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

const source = path.resolve(process.argv[2] || DEFAULT_PGN);
const games = parseGames(readFileSync(source, "utf8"));
const puzzles = [];
const skipped = [];
const recovered = [];

for (let i = 0; i < games.length; i += 1) {
  const chunk = games[i];
  const event = header(chunk, "Event") || String(i + 1);
  const fen = header(chunk, "FEN");
  const label = `Event ${event}`;
  if (!fen) {
    skipped.push(`${label}: missing FEN`);
    continue;
  }
  let chess;
  try {
    chess = new Chess(fen);
  } catch (err) {
    skipped.push(`${label}: bad FEN — ${err.message}`);
    continue;
  }
  if (chess.isCheckmate() || chess.isStalemate() || alreadyGivingCheck(chess)) {
    skipped.push(`${label}: starting position is already over`);
    continue;
  }

  const tokens = sanTokens(chunk);
  let line = lineFromSan(fen, tokens);
  if (!lineIsMate(fen, line)) {
    const first = tquFirstUci(chunk) || line?.[0];
    const healed = first ? recoverMateInTwo(fen, first) : null;
    if (!lineIsMate(fen, healed)) {
      skipped.push(`${label}: no legal mate in two`);
      continue;
    }
    recovered.push(event);
    line = healed;
  }

  puzzles.push([event, fen, line]);
}

writeFileSync(OUT, `${JSON.stringify(puzzles, null, 2)}\n`);
console.log(`Wrote ${OUT} (${puzzles.length} puzzles from ${games.length} games).`);
if (recovered.length) console.log(`Recovered mating line for Event ${recovered.join(", ")}.`);
if (skipped.length) {
  console.log(`Skipped ${skipped.length}:`);
  for (const row of skipped) console.log(`  ${row}`);
}
