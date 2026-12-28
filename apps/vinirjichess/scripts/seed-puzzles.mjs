/**
 * Seeds the Puzzles table.
 *
 *   node --env-file=.env.local scripts/seed-puzzles.mjs
 *     Loads the bundled starter set (16 puzzles). Enough for development.
 *
 *   node --env-file=.env.local scripts/seed-puzzles.mjs path/to/lichess_db_puzzle.csv [limit]
 *     Loads the Lichess puzzle database. Download and decompress it first:
 *       curl -O https://database.lichess.org/lichess_db_puzzle.csv.zst
 *       zstd -d lichess_db_puzzle.csv.zst
 *     The full file is several million puzzles; pass a limit to load a slice.
 *
 * The Lichess CSV gives the position *before* the opponent's move, and the
 * first move in its Moves column is that opponent move. We apply it for the
 * stored solver FEN, and keep `initialFen` + `opening` so the client can play
 * the opponent move immediately (Lichess-style) when the puzzle starts.
 */
import { createReadStream, readFileSync } from "fs";
import { createInterface } from "readline";
import { Chess } from "chess.js";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, BatchWriteCommand } from "@aws-sdk/lib-dynamodb";

const [csvPath, limitArg] = process.argv.slice(2);
const limit = Number(limitArg || 20000);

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

const ratingBandFor = (rating) => Math.max(0, Math.floor(rating / 200) * 200);

let written = 0;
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

if (!csvPath) {
  console.log("Seeding the bundled starter puzzles...");

  const source = readFileSync(
    new URL("../src/lib/puzzles/starterPuzzles.ts", import.meta.url),
    "utf8",
  );
  const start = source.indexOf("export const STARTER_PUZZLES");
  const arrayStart = source.indexOf("[", start);
  const arrayEnd = source.indexOf("\n];", arrayStart);
  const puzzles = eval(source.slice(arrayStart, arrayEnd + 2));

  for (const puzzle of puzzles) {
    await put({
      puzzleId: puzzle.puzzleId,
      fen: puzzle.fen,
      solution: puzzle.solution,
      rating: puzzle.rating,
      ratingBand: ratingBandFor(puzzle.rating),
      themes: puzzle.themes,
      source: "starter",
    });
  }

  await flush();
  console.log(`Done. ${written} starter puzzles seeded into ${TABLE}.`);
  process.exit(0);
}

console.log(`Seeding from ${csvPath} (limit ${limit})...`);

const reader = createInterface({
  input: createReadStream(csvPath),
  crlfDelay: Infinity,
});

let skipped = 0;
let isHeader = true;

for await (const line of reader) {
  if (isHeader) {
    isHeader = false;
    if (line.startsWith("PuzzleId")) continue;
  }
  if (written + buffer.length >= limit) break;
  if (!line.trim()) continue;

  // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
  const [puzzleId, fen, moves, ratingRaw, , , , themesRaw] = line.split(",");
  const rating = Number(ratingRaw);
  if (!puzzleId || !fen || !moves || !Number.isFinite(rating)) {
    skipped += 1;
    continue;
  }

  const uciMoves = moves.trim().split(" ");
  if (uciMoves.length < 2) {
    skipped += 1;
    continue;
  }

  const chess = new Chess();
  try {
    chess.load(fen);
    const [opening, ...solution] = uciMoves;
    const initialFen = fen;
    chess.move({
      from: opening.slice(0, 2),
      to: opening.slice(2, 4),
      promotion: opening[4] || "q",
    });

    await put({
      puzzleId,
      fen: chess.fen(),
      initialFen,
      opening,
      solution,
      rating,
      ratingBand: ratingBandFor(rating),
      themes: themesRaw ? themesRaw.trim().split(" ").filter(Boolean) : [],
      source: "lichess",
    });
  } catch {
    skipped += 1;
  }
}

await flush();
console.log(`Done. ${written} puzzles written, ${skipped} skipped.`);
