#!/usr/bin/env node
/**
 * Copy production secrets from .env.local into GitHub Actions.
 * Never prints secret values. Never copies DDB_ENDPOINT (that is local Dynamo).
 *
 *   npm run secrets:github
 */
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

const REPO = "sreecharan-desu/vinirjichess";
const PROD_APP_URL = "https://www.vinirjichess.org";

function loadEnvLocal() {
  const env = {};
  if (!existsSync(".env.local")) return env;
  for (const raw of readFileSync(".env.local", "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    let v = line.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    env[line.slice(0, i).trim()] = v;
  }
  return env;
}

function productionUrl(value) {
  if (!value) return "";
  try {
    const host = new URL(value).hostname;
    if (host === "localhost" || host === "127.0.0.1") return "";
    return value;
  } catch {
    return "";
  }
}

function setSecret(name, value) {
  if (!value) {
    console.log(`[github-secrets] skip ${name} (empty)`);
    return false;
  }
  const r = spawnSync("gh", ["secret", "set", name, "-R", REPO], {
    input: value,
    encoding: "utf8",
  });
  if (r.status !== 0) {
    console.error(`[github-secrets] failed ${name}: ${(r.stderr || r.stdout || "").trim().slice(0, 200)}`);
    return false;
  }
  console.log(`[github-secrets] set ${name}`);
  return true;
}

const file = loadEnvLocal();
const env = { ...file, ...process.env };

const firebase =
  env.FIREBASE_SERVICE_ACCOUNT ||
  (env.FIREBASE_SERVICE_ACCOUNT_PATH && existsSync(env.FIREBASE_SERVICE_ACCOUNT_PATH)
    ? readFileSync(env.FIREBASE_SERVICE_ACCOUNT_PATH, "utf8")
    : existsSync("firebase-service-account.json")
      ? readFileSync("firebase-service-account.json", "utf8")
      : "");

const cron = env.CRON_SECRET || env.WS_INTERNAL_SECRET || "";
const appUrl = productionUrl(env.NEXT_PUBLIC_APP_URL) || PROD_APP_URL;

let ok = true;
ok = setSecret("AWS_ACCESS_KEY_ID", env.AWS_ACCESS_KEY_ID) && ok;
ok = setSecret("AWS_SECRET_ACCESS_KEY", env.AWS_SECRET_ACCESS_KEY) && ok;
ok = setSecret("FIREBASE_SERVICE_ACCOUNT", firebase) && ok;
ok = setSecret("CRON_SECRET", cron) && ok;
ok = setSecret("WS_INTERNAL_SECRET", env.WS_INTERNAL_SECRET || cron) && ok;
ok = setSecret("NEXT_PUBLIC_FIREBASE_PROJECT_ID", env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) && ok;
ok = setSecret("NEXT_PUBLIC_APP_URL", appUrl) && ok;
if (!ok) process.exit(1);
console.log("[github-secrets] Lightsail workflow can now run from Actions → Redeploy Lightsail → Run workflow");
