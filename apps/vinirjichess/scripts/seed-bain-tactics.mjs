/**
 * Seeds Bain theme PGNs into Dynamo with theme tags from bain-tactics/index.json.
 *
 * Bain convention (unlike tactics.pgn):
 *   - FEN is already the solver to move
 *   - ply 1 = the correct answer (no auto-played blunder)
 *   - remaining plies = optional follow-up line
 *
 *   node scripts/split-bain-tactics.mjs
 *   node --env-file=.env.local scripts/seed-bain-tactics.mjs
 *   CREATE_AWS_TABLES=1 node --env-file=.env.local scripts/seed-bain-tactics.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, BatchWriteCommand } from "@aws-sdk/lib-dynamodb";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.resolve(process.argv[2] || path.join(ROOT, "bain-tactics"));

const useAws = process.env.CREATE_AWS_TABLES === "1";
const region = useAws
  ? process.env.LIGHTSAIL_REGION || process.env.PROD_AWS_REGION || "ap-south-1"
  : process.env.AWS_REGION || "us-east-1";

const doc = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region,
    ...(!useAws && process.env.DDB_ENDPOINT
      ? {
          endpoint: process.env.DDB_ENDPOINT,
          credentials: { accessKeyId: "local", secretAccessKey: "local" },
        }
      : {}),
  }),
  { marshallOptions: { removeUndefinedValues: true } },
);

const TABLE = process.env.DDB_PUZZLES_TABLE || "Puzzles";
const RESULT = /^(1-0|0-1|1\/2-1\/2|\*)$/;
const ratingBandFor = (rating) => Math.max(0, Math.floor(rating / 200) * 200);

function normalizeUci(uci) {
  if (uci.length === 5) return uci.slice(0, 4) + uci[4].toLowerCase();
  return uci;
}

function moveUci(move) {
  return normalizeUci(`${move.from}${move.to}${move.promotion || ""}`);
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

function sanTokens(chunk) {
  let body = chunk.replace(/\{[^}]*\}/g, " ");
  while (/\([^()]*\)/.test(body)) body = body.replace(/\([^()]*\)/g, " ");
  body = body
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\$\d+/g, " ")
    .replace(/\d+\.(\.\.)?/g, " ");
  return body.split(/\s+/).filter((token) => token && !RESULT.test(token));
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

function positionIsOver(chess) {
  try {
    if (chess.isCheckmate() || chess.isStalemate()) return true;
  } catch {
    return true;
  }
  return alreadyGivingCheck(chess);
}

/**
 * Solver-to-move from FEN. First SAN is the answer — do not store opening/initialFen.
 */
function puzzleFromChunk(chunk, themes, slug, index) {
  try {
    const fen = header(chunk, "FEN");
    if (!fen) return null;
    const tokens = sanTokens(chunk);
    if (tokens.length < 1) return null;

    let chess;
    try {
      chess = new Chess(fen);
    } catch {
      return null;
    }
    if (positionIsOver(chess)) return null;

    const solution = [];
    for (const token of tokens) {
      let move;
      try {
        move = chess.move(token);
      } catch {
        move = null;
      }
      if (!move) break;
      solution.push(moveUci(move));
    }
    if (!solution.length) return null;

    // First solver ply must be legal from the stored FEN.
    const check = new Chess(fen);
    const first = solution[0];
    let firstOk;
    try {
      firstOk = check.move({
        from: first.slice(0, 2),
        to: first.slice(2, 4),
        promotion: first[4] || "q",
      });
    } catch {
      firstOk = null;
    }
    if (!firstOk) return null;

    return {
      puzzleId: `bain-${slug}-${index + 1}`,
      fen,
      solution,
      rating: 1400,
      ratingBand: ratingBandFor(1400),
      themes,
      source: "bain",
    };
  } catch {
    return null;
  }
}

let written = 0;
let skipped = 0;
let buffer = [];

async function flush() {
  if (!buffer.length) return;
  const batch = buffer;
  buffer = [];
  await doc.send(
    new BatchWriteCommand({
      RequestItems: { [TABLE]: batch.map((Item) => ({ PutRequest: { Item } })) },
    }),
  );
  written += batch.length;
}

async function put(item) {
  buffer.push(item);
  if (buffer.length === 25) await flush();
}

const indexPath = path.join(DIR, "index.json");
const index = JSON.parse(readFileSync(indexPath, "utf8"));

console.log(`Seeding Bain themes from ${DIR} (solver moves first, no blunder intro)...`);

for (const entry of index) {
  const pgnPath = path.join(DIR, entry.file);
  const games = parseGames(readFileSync(pgnPath, "utf8"));
  let themeOk = 0;
  for (let i = 0; i < games.length; i += 1) {
    const puzzle = puzzleFromChunk(games[i], entry.themes, entry.slug, i);
    if (puzzle) {
      await put(puzzle);
      themeOk += 1;
    } else skipped += 1;
  }
  console.log(`  ${entry.slug}: ${themeOk}/${games.length}`);
}

await flush();
console.log(`Done. ${written} written, ${skipped} skipped → ${TABLE}.`);
