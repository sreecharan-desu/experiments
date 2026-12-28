#!/usr/bin/env node
/**
 * Creates VAPID keys + a cron secret and appends them to .env.local
 * when they are missing. Never overwrites existing keys (pass --force).
 *
 *   npm run push:keys
 */
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import webpush from "web-push";

const ENV_FILE = process.env.ENV_FILE || ".env.local";
const force = process.argv.includes("--force");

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

const env = loadEnvFile(ENV_FILE);
const keys = webpush.generateVAPIDKeys();
const cronSecret = randomBytes(32).toString("hex");

const additions = [];

function missing(key) {
  return force || !env[key] || !String(env[key]).trim();
}

if (missing("NEXT_PUBLIC_VAPID_PUBLIC_KEY") || missing("VAPID_PRIVATE_KEY")) {
  additions.push(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${keys.publicKey}`);
  additions.push(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
}
if (missing("VAPID_SUBJECT")) {
  additions.push("VAPID_SUBJECT=mailto:vinirjichess@localhost");
}
if (missing("CRON_SECRET")) {
  additions.push(`CRON_SECRET=${cronSecret}`);
}

if (additions.length === 0) {
  console.log(`Web push keys already present in ${ENV_FILE}. Pass --force to rotate.`);
  process.exit(0);
}

const block = `\n# Web Push (generated ${new Date().toISOString()})\n${additions.join("\n")}\n`;
appendFileSync(ENV_FILE, block);
console.log(`Wrote ${additions.length} value(s) to ${ENV_FILE}`);
console.log("Copy the same keys into Vercel (Production + Preview):");
for (const line of additions) {
  const eq = line.indexOf("=");
  console.log(`  ${line.slice(0, eq)}`);
}
console.log("Then run: npm run db:tables");
