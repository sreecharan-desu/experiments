#!/usr/bin/env node
/**
 * Tear down the live-game Lightsail box so it stops billing.
 * DynamoDB is untouched.
 *
 *   npm run lightsail:down
 *
 * Bring it back later (after Vercel Pro):
 *   npm run lightsail:up
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, unlinkSync } from "node:fs";

function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const s = line.trim();
    if (!s || s.startsWith("#") || !s.includes("=")) continue;
    const i = s.indexOf("=");
    const k = s.slice(0, i).trim();
    let v = s.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env) || !process.env[k]) process.env[k] = v;
  }
}

function log(msg) {
  console.log(`[lightsail-down] ${msg}`);
}

function aws(args, { json = false, ok = [0] } = {}) {
  const r = spawnSync(
    "aws",
    [...args, "--region", REGION, ...(json ? ["--output", "json"] : [])],
    { encoding: "utf8", env: process.env },
  );
  if (!ok.includes(r.status ?? 1)) {
    throw new Error((r.stderr || r.stdout || `aws ${args[0]} failed`).trim().slice(0, 400));
  }
  const out = (r.stdout || "").trim();
  return json && out ? JSON.parse(out) : out;
}

loadEnvLocal();

const REGION =
  process.env.LIGHTSAIL_REGION || process.env.AWS_DEFAULT_REGION || "ap-south-1";
const NAME = process.env.LIGHTSAIL_INSTANCE_NAME || "vinirjichess-ws";
const STATIC = `${NAME}-ip`;

process.env.AWS_DEFAULT_REGION = REGION;
delete process.env.AWS_PROFILE;
delete process.env.AWS_SESSION_TOKEN;

log(`region=${REGION} instance=${NAME}`);

try {
  aws(["lightsail", "get-instance", "--instance-name", NAME], { json: true });
  log(`deleting instance ${NAME}`);
  aws(["lightsail", "delete-instance", "--instance-name", NAME, "--force-delete-add-ons"]);
} catch (err) {
  if (/NotFound|does not exist/i.test(err.message)) log("instance already gone");
  else throw err;
}

try {
  const ips = aws(["lightsail", "get-static-ips"], { json: true });
  const found = (ips.staticIps || []).find((s) => s.name === STATIC);
  if (found) {
    if (found.isAttached) {
      try {
        aws(["lightsail", "detach-static-ip", "--static-ip-name", STATIC]);
      } catch {
        /* instance delete already detached it */
      }
    }
    log(`releasing static IP ${STATIC} (unattached IPs start costing money)`);
    aws(["lightsail", "release-static-ip", "--static-ip-name", STATIC]);
  } else {
    log("no static IP to release");
  }
} catch (err) {
  log(`static IP note: ${err.message.slice(0, 200)}`);
}

if (existsSync("docs/lightsail-instance.txt")) {
  unlinkSync("docs/lightsail-instance.txt");
}

console.log(`
[lightsail-down] Done. Lightsail is not billing.

  Database (DynamoDB) is still in AWS — that stays pay-per-use.

  When Vercel Pro is ready:
    npm run lightsail:up
`);
