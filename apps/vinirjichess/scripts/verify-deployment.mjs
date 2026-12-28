#!/usr/bin/env node
/**
 * Preflight check. Reports whether the environment is complete enough to run
 * the app, and reaches the services it is configured against. Read-only: it
 * never creates, deletes or deploys anything.
 *
 *   node scripts/verify-deployment.mjs
 */

import { readFileSync, existsSync } from "node:fs";
import { DynamoDBClient, DescribeTableCommand } from "@aws-sdk/client-dynamodb";

const ENV_FILE = process.env.ENV_FILE || ".env.local";

const PUBLIC_FIREBASE_VARS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
];

const TABLE_VARS = [
  ["DDB_USERS_TABLE", "Users"],
  ["DDB_USERNAMES_TABLE", "Usernames"],
  ["DDB_GAMES_TABLE", "Games"],
  ["DDB_TEAMS_TABLE", "Teams"],
  ["DDB_TEAM_MEMBERS_TABLE", "TeamMembers"],
  ["DDB_TOURNAMENTS_TABLE", "Tournaments"],
  ["DDB_TOURNAMENT_ENTRIES_TABLE", "TournamentEntries"],
  ["DDB_TOURNAMENT_PAIRINGS_TABLE", "TournamentPairings"],
  ["DDB_LESSONS_TABLE", "LessonProgress"],
  ["DDB_PUZZLES_TABLE", "Puzzles"],
  ["DDB_PUZZLE_RUNS_TABLE", "PuzzleRuns"],
  ["DDB_PUSH_SUBSCRIPTIONS_TABLE", "PushSubscriptions"],
  ["DDB_PUSH_DISPATCHES_TABLE", "PushDispatches"],
  ["DDB_FEEDBACK_TABLE", "FeedbackReports"],
];

let failures = 0;
let warnings = 0;

const pass = (msg) => console.log(`  ok    ${msg}`);
const warn = (msg) => {
  warnings += 1;
  console.log(`  warn  ${msg}`);
};
const fail = (msg) => {
  failures += 1;
  console.log(`  FAIL  ${msg}`);
};

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const env = {};
  for (const rawLine of readFileSync(path, "utf8").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

const fileEnv = loadEnvFile(ENV_FILE);
const env = { ...fileEnv, ...process.env };
const has = (key) => typeof env[key] === "string" && env[key].length > 0;

console.log(`\nVinirji Chess preflight  (env: ${ENV_FILE})\n`);

console.log("Environment file");
if (existsSync(ENV_FILE)) pass(`${ENV_FILE} found`);
else fail(`${ENV_FILE} missing — copy .env.example and fill it in`);

console.log("\nFirebase (client)");
for (const key of PUBLIC_FIREBASE_VARS) {
  if (has(key)) pass(key);
  else fail(`${key} is not set`);
}

console.log("\nFirebase (admin)");
if (has("FIREBASE_SERVICE_ACCOUNT")) {
  try {
    const parsed = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
    if (parsed.project_id && parsed.private_key) pass("FIREBASE_SERVICE_ACCOUNT parses as a service account");
    else fail("FIREBASE_SERVICE_ACCOUNT is missing project_id or private_key");
  } catch {
    fail("FIREBASE_SERVICE_ACCOUNT is not valid JSON");
  }
} else if (existsSync("firebase-service-account.json")) {
  pass("firebase-service-account.json found (local development fallback)");
} else {
  fail("No admin credentials: set FIREBASE_SERVICE_ACCOUNT or add firebase-service-account.json");
}

const endpoint = env.DDB_ENDPOINT;
const isLocalDb = Boolean(endpoint);

console.log(`\nDynamoDB (${isLocalDb ? `local at ${endpoint}` : `AWS ${env.AWS_REGION || "region unset"}`})`);
if (!isLocalDb) {
  if (has("AWS_ACCESS_KEY_ID") && has("AWS_SECRET_ACCESS_KEY")) pass("AWS credentials present");
  else fail("AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY are not set");
  if (has("AWS_REGION")) pass(`AWS_REGION=${env.AWS_REGION}`);
  else fail("AWS_REGION is not set");
}

const client = new DynamoDBClient({
  region: env.AWS_REGION || "ap-south-1",
  ...(endpoint ? { endpoint } : {}),
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID || "local",
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY || "local",
  },
});

for (const [key, fallback] of TABLE_VARS) {
  const table = env[key] || fallback;
  try {
    const { Table } = await client.send(new DescribeTableCommand({ TableName: table }));
    pass(`${table} (${Table.TableStatus}, ${Table.ItemCount ?? 0} items)`);
  } catch (err) {
    if (err.name === "ResourceNotFoundException") {
      fail(`${table} does not exist — run: npm run db:tables`);
    } else {
      fail(`${table} could not be described: ${err.name}`);
    }
  }
}

console.log("\nLive game server");
const wsUrl = env.NEXT_PUBLIC_WS_URL;
if (!wsUrl) {
  fail("NEXT_PUBLIC_WS_URL is not set — live tournament games will not connect");
} else {
  pass(`NEXT_PUBLIC_WS_URL=${wsUrl}`);
  try {
    const res = await fetch(new URL("/health", wsUrl), {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) pass(`server responded at ${wsUrl}/health`);
    else warn(`server at ${wsUrl} replied ${res.status}`);
  } catch {
    warn(`no server reachable at ${wsUrl} — start it with: npm run ws`);
  }
}
if (!env.WS_ALLOWED_ORIGINS) {
  warn("WS_ALLOWED_ORIGINS is not set — the server will fall back to localhost only");
}

console.log("\nWeb Push");
if (has("NEXT_PUBLIC_VAPID_PUBLIC_KEY") && has("VAPID_PRIVATE_KEY")) {
  pass("VAPID public + private keys set");
} else {
  warn("VAPID keys missing — tournament/board alerts will no-op. Run: npm run push:keys");
}
if (has("CRON_SECRET")) pass("CRON_SECRET set");
else warn("CRON_SECRET missing — set it before exposing /api/cron/push on Vercel");

console.log(
  `\n${failures === 0 ? "Ready." : `${failures} problem(s) must be fixed.`}` +
    (warnings ? ` ${warnings} warning(s).` : "") +
    "\n",
);

process.exit(failures === 0 ? 0 : 1);
