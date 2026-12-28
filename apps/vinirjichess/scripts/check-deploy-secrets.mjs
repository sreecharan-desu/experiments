#!/usr/bin/env node
/**
 * Tells you what the client still needs to hand over before an end-to-end
 * production deploy. Read-only. Never prints secret values.
 *
 *   npm run secrets
 */
import { readFileSync, existsSync } from "node:fs";

const ENV_FILE = process.env.ENV_FILE || ".env.local";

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

const env = { ...loadEnvFile(ENV_FILE), ...process.env };

function isPlaceholder(value) {
  if (typeof value !== "string" || value.trim().length === 0) return true;
  const v = value.trim().toLowerCase();
  return (
    v.includes("your_") ||
    v.includes("your-") ||
    v.includes("changeme") ||
    v === "local" ||
    v.endsWith("...")
  );
}

function has(key) {
  return !isPlaceholder(env[key]);
}

function looksLikeProdWs(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    return !["localhost", "127.0.0.1"].includes(u.hostname);
  } catch {
    return false;
  }
}

const rows = [];

function row(status, item, ask, notes = "") {
  rows.push({ status, item, ask, notes });
}

// --- Firebase client (web app) ---
const firebaseClientKeys = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
];
const firebaseClientOk = firebaseClientKeys.every(has);
row(
  firebaseClientOk ? "HAVE" : "NEED",
  "Firebase web config (6 public keys)",
  firebaseClientOk
    ? "—"
    : "Firebase Console → Project settings → Your apps → Web app config",
  firebaseClientOk
    ? `project: ${env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}`
    : `missing: ${firebaseClientKeys.filter((k) => !has(k)).join(", ")}`,
);

// --- Firebase Admin ---
let adminStatus = "NEED";
let adminNotes = "";
if (has("FIREBASE_SERVICE_ACCOUNT")) {
  try {
    const parsed = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
    if (parsed.project_id && parsed.private_key) {
      adminStatus = "HAVE";
      adminNotes = "FIREBASE_SERVICE_ACCOUNT JSON is set (ready for Vercel)";
    } else {
      adminNotes = "JSON present but missing project_id / private_key";
    }
  } catch {
    adminNotes = "FIREBASE_SERVICE_ACCOUNT is not valid JSON";
  }
} else if (existsSync("firebase-service-account.json")) {
  adminStatus = "LOCAL";
  adminNotes =
    "file exists for local only — paste the same JSON into Vercel as FIREBASE_SERVICE_ACCOUNT";
} else {
  adminNotes =
    "need a service account key JSON (Firebase Console → Project settings → Service accounts → Generate new private key)";
}
row(
  adminStatus,
  "Firebase Admin service account JSON",
  adminStatus === "HAVE"
    ? "—"
    : "Firebase Console → Service accounts → Generate new private key (or share the existing one)",
  adminNotes,
);

// --- AWS ---
const awsKeysOk = has("AWS_ACCESS_KEY_ID") && has("AWS_SECRET_ACCESS_KEY");
const awsRegionOk = has("AWS_REGION");
const usingLocalDb = Boolean(env.DDB_ENDPOINT);

row(
  awsKeysOk ? "HAVE" : "NEED",
  "AWS access key + secret",
  awsKeysOk
    ? "—"
    : "IAM user with DynamoDB access (Access key ID + Secret access key)",
  awsKeysOk
    ? `region will be ${env.AWS_REGION || "(unset)"}`
    : "required for production DynamoDB; local Docker DB does not need these",
);

row(
  awsRegionOk ? "HAVE" : "NEED",
  "AWS region",
  awsRegionOk ? "—" : "Confirm region (recommended: ap-south-1 for India)",
  awsRegionOk ? env.AWS_REGION : "",
);

row(
  usingLocalDb ? "LOCAL" : "HAVE",
  "DynamoDB target",
  usingLocalDb
    ? "Confirm AWS account where tables should live; leave DDB_ENDPOINT unset in production"
    : "—",
  usingLocalDb
    ? `currently pointed at local ${env.DDB_ENDPOINT}`
    : "pointing at real AWS",
);

row(
  "NEED",
  "DynamoDB tables in AWS (13 tables + indexes)",
  "Either: (a) AWS console access so we create them, or (b) confirm an IAM key that can CreateTable",
  "Tables: Users, Usernames, Games, Teams, TeamMembers, Tournaments, TournamentEntries, TournamentPairings, LessonProgress, Puzzles, PuzzleRuns, PushSubscriptions, PushDispatches",
);

// --- Hosting / WS ---
const wsProd = looksLikeProdWs(env.NEXT_PUBLIC_WS_URL);
row(
  wsProd ? "HAVE" : "NEED",
  "Live game server host URL",
  "Where should Socket.IO run? (Railway / Render / Fly / AWS EC2 / existing VPS). We need a public HTTPS URL.",
  wsProd
    ? env.NEXT_PUBLIC_WS_URL
    : `currently ${env.NEXT_PUBLIC_WS_URL || "(unset)"} — localhost only`,
);

row(
  "NEED",
  "Production site domain / Vercel project",
  "Vercel account access (or invite), and the final domain (e.g. vinirjichess.vercel.app or custom domain)",
  "Also used to set WS_ALLOWED_ORIGINS",
);

const origins = env.WS_ALLOWED_ORIGINS || "";
const originsProd =
  origins.length > 0 &&
  !origins.includes("localhost") &&
  !origins.includes("127.0.0.1");
row(
  originsProd ? "HAVE" : "NEED",
  "WS_ALLOWED_ORIGINS (production site origin)",
  "The exact https://… origin of the deployed site (comma-separated if several)",
  origins || "(unset)",
);

const vapidOk =
  has("NEXT_PUBLIC_VAPID_PUBLIC_KEY") && has("VAPID_PRIVATE_KEY");
row(
  vapidOk ? "HAVE" : "NEED",
  "Web Push VAPID keys",
  vapidOk ? "—" : "Run npm run push:keys locally, then paste the same keys into Vercel",
  vapidOk ? "public + private keys set" : "needed for tournament / board / come-back alerts",
);

row(
  has("CRON_SECRET") ? "HAVE" : "NEED",
  "CRON_SECRET (Vercel cron bearer)",
  has("CRON_SECRET") ? "—" : "Add a long random string; Vercel Cron sends it as Authorization",
  has("CRON_SECRET") ? "set" : "protects /api/cron/push and /api/cron/daily-tactic",
);

row(
  has("WS_INTERNAL_SECRET") || has("CRON_SECRET") ? "HAVE" : "NEED",
  "WS_INTERNAL_SECRET (Lightsail → Vercel tick)",
  has("WS_INTERNAL_SECRET") || has("CRON_SECRET")
    ? "—"
    : "Same long random string on the live server and Vercel so tournament ticks can wake games",
  has("WS_INTERNAL_SECRET")
    ? "set"
    : has("CRON_SECRET")
      ? "will fall back to CRON_SECRET on deploy"
      : "without this, Lightsail cannot POST /api/internal/tournaments/tick",
);

row(
  has("NEXT_PUBLIC_APP_URL") && !String(env.NEXT_PUBLIC_APP_URL || "").includes("localhost")
    ? "HAVE"
    : "NEED",
  "NEXT_PUBLIC_APP_URL (production site)",
  has("NEXT_PUBLIC_APP_URL") && !String(env.NEXT_PUBLIC_APP_URL || "").includes("localhost")
    ? "—"
    : "https://… URL of the Vercel app so the live server can call tick/wake",
  env.NEXT_PUBLIC_APP_URL || "(unset)",
);

// --- Access portals ---
row(
  "NEED",
  "Portal access",
  "Invite / credentials for: Firebase Console, AWS Console (or IAM key), Vercel",
  "Without at least one of console access or API keys per service, we cannot deploy end-to-end",
);

const need = rows.filter((r) => r.status === "NEED");
const localOnly = rows.filter((r) => r.status === "LOCAL");
const have = rows.filter((r) => r.status === "HAVE");

console.log(`\nVinirji Chess — secrets for end-to-end deploy\n(env file: ${ENV_FILE})\n`);

const pad = (s, n) => (s + " ".repeat(n)).slice(0, n);
console.log(`${pad("STATUS", 8)} ${pad("ITEM", 48)} ASK THE CLIENT FOR`);
console.log(`${"-".repeat(8)} ${"-".repeat(48)} ${"-".repeat(40)}`);
for (const r of rows) {
  const colour =
    r.status === "HAVE" ? "\x1b[32m" : r.status === "LOCAL" ? "\x1b[33m" : "\x1b[31m";
  console.log(
    `${colour}${pad(r.status, 8)}\x1b[0m ${pad(r.item, 48)} ${r.ask === "—" ? "—" : r.ask}`,
  );
  if (r.notes) console.log(`${"".padEnd(9)}${"".padEnd(49)}\x1b[90m${r.notes}\x1b[0m`);
}

console.log(`\nSummary: ${have.length} ready, ${localOnly.length} local-only, ${need.length} still needed from the client.\n`);

if (need.length) {
  console.log("Call checklist (copy/paste):\n");
  const bullets = [
    "1. AWS Access Key ID + Secret Access Key (IAM user with DynamoDB full access on the project tables), and confirm region (prefer ap-south-1).",
    "2. Permission to create 13 DynamoDB tables in that AWS account (or create them for us).",
    "3. Firebase Admin service account JSON (Project settings → Service accounts → Generate new private key) — unless they already shared the file we have locally.",
    "4. Vercel project access (invite the deploy account) and the production domain.",
    "5. A host for the live game WebSocket server (Railway/Render/Fly/VPS) — or say if they already have one — plus the public URL we should put in NEXT_PUBLIC_WS_URL.",
    "6. Confirm WS CORS origin = the production site URL (e.g. https://their-domain.com).",
  ];
  // Firebase client already present in this workspace — don't ask again unless missing.
  if (!firebaseClientOk) {
    bullets.unshift(
      "0. Firebase web app config (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId).",
    );
  }
  for (const b of bullets) console.log(`  ${b}`);
  console.log("");
}

process.exit(need.length === 0 ? 0 : 1);
