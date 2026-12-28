/**
 * Seeds Dynamo from a tactics-style PGN where:
 *   - FEN is the position *before* the opponent's move
 *   - ply 1 = opponent (shown immediately / animated on start)
 *   - ply 2+ = solution with the solver to move after ply 1
 *
 * Used for Puzzle Rush / Storm / Jet (not the client-side mate packs).
 *
 *   node --env-file=.env.local scripts/seed-tactics-pgn.mjs
 *   node --env-file=.env.local scripts/seed-tactics-pgn.mjs path/to/tactics.pgn [limit]
 *
 * Bain theme files work the same way when the mainline is opponent-then-solver:
 *   node --env-file=.env.local scripts/seed-tactics-pgn.mjs bain-tactics/pins.pgn
 */
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, BatchWriteCommand } from "@aws-sdk/lib-dynamodb";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [pgnArg, limitArg] = process.argv.slice(2);
const PGN = path.resolve(pgnArg || path.join(ROOT, "tactics.pgn"));
const limit = Number(limitArg || 0) || Infinity;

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

/** chess.js can throw on some FENs under Node 22+ (BigInt hash). Treat those as unusable. */
function positionIsOver(chess) {
  try {
    if (chess.isCheckmate() || chess.isStalemate()) return true;
  } catch {
    return true;
  }
  return alreadyGivingCheck(chess);
}

function puzzleFromChunk(chunk, index) {
  try {
    const fen = header(chunk, "FEN");
    const event = header(chunk, "Event") || String(index + 1);
    const white = header(chunk, "White");
    const black = header(chunk, "Black");
    if (!fen) return null;

    const tokens = sanTokens(chunk);
    if (tokens.length < 2) return null;

    let chess;
    try {
      chess = new Chess(fen);
    } catch {
      return null;
    }
    if (positionIsOver(chess)) return null;

    let openingMove;
    try {
      openingMove = chess.move(tokens[0]);
    } catch {
      openingMove = null;
    }
    if (!openingMove) return null;
    const opening = moveUci(openingMove);
    const initialFen = fen;
    const solverFen = chess.fen();

    if (positionIsOver(chess)) return null;

    const solution = [];
    for (const token of tokens.slice(1)) {
      let move;
      try {
        move = chess.move(token);
      } catch {
        move = null;
      }
      if (!move) break;
      solution.push(moveUci(move));
    }
    if (solution.length === 0) return null;

    // Verify the first solver ply is legal from the stored FEN.
    const check = new Chess(solverFen);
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

    const idBase = event.replace(/\s+/g, "-").slice(0, 40);
    return {
      puzzleId: `tac-${idBase}-${index + 1}`,
      fen: solverFen,
      initialFen,
      opening,
      solution,
      rating: 1500,
      ratingBand: ratingBandFor(1500),
      themes: [],
      source: "tactics-pgn",
      solver: white === "solver" ? "w" : black === "solver" ? "b" : undefined,
    };
  } catch {
    return null;
  }
}

let written = 0;
let skipped = 0;
let buffer = [];

async function flush() {
  if (buffer.length === 0) return;
  const batch = buffer;
  buffer = [];
  await doc.send(
    new BatchWriteCommand({
      RequestItems: { [TABLE]: batch.map((Item) => ({ PutRequest: { Item } })) },
    }),
  );
  written += batch.length;
  if (written % 1000 === 0) console.log(`  ${written} puzzles written...`);
}

async function put(item) {
  buffer.push(item);
  if (buffer.length === 25) await flush();
}

console.log(`Seeding from ${PGN} (limit ${limit === Infinity ? "all" : limit})...`);

let chunk = "";
let index = 0;
const reader = createInterface({
  input: createReadStream(PGN, { encoding: "utf8" }),
  crlfDelay: Infinity,
});

for await (const line of reader) {
  if (line.startsWith("[Event ") && chunk.trim()) {
    if (written + buffer.length >= limit) break;
    const puzzle = puzzleFromChunk(chunk, index);
    index += 1;
    if (puzzle) await put(puzzle);
    else skipped += 1;
    chunk = `${line}\n`;
    continue;
  }
  chunk += `${line}\n`;
}

if (written + buffer.length < limit && chunk.trim()) {
  const puzzle = puzzleFromChunk(chunk, index);
  if (puzzle) await put(puzzle);
  else skipped += 1;
}

await flush();
console.log(`Done. ${written} puzzles written, ${skipped} skipped → ${TABLE}.`);
