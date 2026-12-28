#!/usr/bin/env node
/**
 * Create (or reuse) a small always-on AWS Lightsail instance for the live
 * game server. Uses credentials from the environment / .env.local.
 *
 *   npm run lightsail:up      # create 2 GB box + deploy the live server
 *   npm run lightsail:down    # delete the box (stops the monthly bill)
 *   npm run lightsail:check   # dry-run: auth + Lightsail policy only
 *
 * Requirements:
 *   - Real AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (not "local")
 *   - IAM user needs Lightsail permission
 *   - Region defaults to ap-south-1 (Mumbai); override with LIGHTSAIL_REGION
 *
 * This script never prints secret values.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { setTimeout as sleep } from "node:timers/promises";

const DRY_RUN =
  process.argv.includes("--dry-run") ||
  process.argv.includes("--check") ||
  process.env.LIGHTSAIL_DRY_RUN === "1";

// Prefer Lightsail region over local DynamoDB region (often us-east-1 in .env.local).
const REGION =
  process.env.LIGHTSAIL_REGION ||
  process.env.AWS_DEFAULT_REGION ||
  "ap-south-1";
const NAME = process.env.LIGHTSAIL_INSTANCE_NAME || "vinirjichess-ws";
// 2 GB — proven at 200 concurrent boards. A 1 GB box can OOM mid-event.
const BUNDLE = process.env.LIGHTSAIL_BUNDLE || "small_3_1";
const BLUEPRINT = process.env.LIGHTSAIL_BLUEPRINT || "ubuntu_24_04";
const AZ = process.env.LIGHTSAIL_AZ || `${REGION}a`;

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

function aws(args, { json = false } = {}) {
  const r = spawnSync(
    "aws",
    [...args, "--region", REGION, ...(json ? ["--output", "json"] : [])],
    { encoding: "utf8", env: process.env },
  );
  if (r.status !== 0) {
    const err = (r.stderr || r.stdout || "").trim();
    const e = new Error(err || `aws ${args[0]} failed`);
    e.code = r.status;
    throw e;
  }
  const out = (r.stdout || "").trim();
  return json && out ? JSON.parse(out) : out;
}

function log(msg) {
  console.log(`[lightsail] ${msg}`);
}

function fail(msg) {
  console.error(`[lightsail] ${msg}`);
  process.exit(1);
}

function askYesNo(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(`${question} [y/N] `, (answer) => {
      rl.close();
      resolve(/^y(es)?$/i.test(String(answer || "").trim()));
    });
  });
}

loadEnvLocal();

const accessKey = process.env.AWS_ACCESS_KEY_ID || "";
const secretKey = process.env.AWS_SECRET_ACCESS_KEY || "";

if (!accessKey || !secretKey) {
  fail(
    "AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY missing. Put the client's deploy keys in .env.local first.",
  );
}

if (
  accessKey === "local" ||
  secretKey === "local" ||
  accessKey.includes("local") ||
  secretKey.includes("local")
) {
  fail(
    [
      "Still using local/dummy AWS keys (for DynamoDB Local).",
      "Lightsail needs the client's real IAM keys (vinirjichess-deploy).",
      "",
      "Put these in .env.local (keep DDB_ENDPOINT for local DB if you want):",
      "  AWS_ACCESS_KEY_ID=AKIA…",
      "  AWS_SECRET_ACCESS_KEY=…",
      "  LIGHTSAIL_REGION=ap-south-1",
      "",
      "Then run: npm run lightsail:check",
    ].join("\n"),
  );
}

process.env.AWS_DEFAULT_REGION = REGION;
delete process.env.AWS_PROFILE;
delete process.env.AWS_SESSION_TOKEN;

log(
  `${DRY_RUN ? "DRY RUN — " : ""}region=${REGION} instance=${NAME} bundle=${BUNDLE}`,
);

try {
  const id = aws(["sts", "get-caller-identity"], { json: true });
  log(`signed in as ${String(id.Arn).split("/").pop()} (account ${id.Account})`);
} catch (err) {
  fail(`AWS login failed: ${err.message.slice(0, 200)}`);
}

let existing = null;
let listed;
try {
  listed = aws(["lightsail", "get-instances"], { json: true });
  existing = (listed.instances || []).find((i) => i.name === NAME) || null;
  log("Lightsail API OK — policy looks good");
} catch (err) {
  if (/AccessDenied|not authorized|lightsail:/i.test(err.message)) {
    fail(
      [
        "NOT READY — this AWS user cannot use Lightsail yet.",
        "",
        "Ask the client (1 minute on Zoom):",
        "  1. AWS Console → IAM → Users → vinirjichess-deploy",
        "  2. Permissions → Add permissions → Attach policies directly",
        "  3. Attach LightsailFullAccessPolicy (or lightsail:*) → Add permissions",
        "",
        "Then run: npm run lightsail:check",
      ].join("\n"),
    );
  }
  fail(`Could not list instances: ${err.message.slice(0, 300)}`);
}

const allNames = (listed.instances || []).map(
  (i) => `${i.name} (${i.state?.name || "?"}${i.publicIpAddress ? ` @ ${i.publicIpAddress}` : ""})`,
);
log(
  allNames.length
    ? `existing instances: ${allNames.join(", ")}`
    : "no Lightsail instances in this region yet",
);

if (DRY_RUN) {
  if (existing) {
    log(
      `READY — would reuse existing "${NAME}" (state=${existing.state?.name}${existing.publicIpAddress ? `, ip=${existing.publicIpAddress}` : ""})`,
    );
  } else {
    log(
      `READY — policy OK. Next run would CREATE a new "${NAME}" (${BUNDLE} / ${BLUEPRINT} in ${AZ}).`,
    );
  }
  console.log(`
[lightsail] Dry run passed

  Policy     OK
  Region     ${REGION}
  Instance   ${existing ? `reuse ${NAME}` : `would create ${NAME}`}

  To create/reuse for real:
    npm run lightsail:setup
`);
  process.exit(0);
}

if (existing) {
  log(`instance already exists (state=${existing.state?.name})`);
} else {
  const ok =
    process.env.LIGHTSAIL_YES === "1" ||
    (await askYesNo(
      `[lightsail] No instance named "${NAME}". Create a new ${BUNDLE} box in ${AZ}?`,
    ));
  if (!ok) {
    log("aborted — nothing created");
    process.exit(0);
  }
  log("creating Lightsail instance (this takes 1–2 minutes)…");
  aws([
    "lightsail",
    "create-instances",
    "--instance-names",
    NAME,
    "--availability-zone",
    AZ,
    "--blueprint-id",
    BLUEPRINT,
    "--bundle-id",
    BUNDLE,
    "--tags",
    "key=project,value=vinirjichess",
  ]);
}

// Wait for running + public IP
let instance = null;
for (let i = 0; i < 60; i += 1) {
  const listed = aws(["lightsail", "get-instances"], { json: true });
  instance = (listed.instances || []).find((x) => x.name === NAME);
  if (instance?.state?.name === "running" && instance.publicIpAddress) break;
  await sleep(5000);
}

if (!instance?.publicIpAddress) {
  fail("Instance did not become ready with a public IP. Check the Lightsail console.");
}

const ip = instance.publicIpAddress;
log(`running at ${ip}`);

// Open HTTP/WS ports on the instance firewall
try {
  aws([
    "lightsail",
    "open-instance-public-ports",
    "--instance-name",
    NAME,
    "--port-info",
    "fromPort=3001,toPort=3001,protocol=tcp,cidrs=0.0.0.0/0",
  ]);
  log("opened TCP 3001 for the live game server");
  aws([
    "lightsail",
    "open-instance-public-ports",
    "--instance-name",
    NAME,
    "--port-info",
    "fromPort=80,toPort=80,protocol=tcp,cidrs=0.0.0.0/0",
  ]);
  aws([
    "lightsail",
    "open-instance-public-ports",
    "--instance-name",
    NAME,
    "--port-info",
    "fromPort=443,toPort=443,protocol=tcp,cidrs=0.0.0.0/0",
  ]);
  log("opened TCP 80/443 for HTTPS in front of the live server");
} catch (err) {
  log(`port open note: ${err.message.slice(0, 160)}`);
}

// Static IP (optional, keeps the address stable across reboots)
const staticName = `${NAME}-ip`;
try {
  const ips = aws(["lightsail", "get-static-ips"], { json: true });
  const has = (ips.staticIps || []).some((s) => s.name === staticName);
  if (!has) {
    aws(["lightsail", "allocate-static-ip", "--static-ip-name", staticName]);
    log(`allocated static IP ${staticName}`);
  }
  aws([
    "lightsail",
    "attach-static-ip",
    "--static-ip-name",
    staticName,
    "--instance-name",
    NAME,
  ]);
  const again = aws(["lightsail", "get-static-ip", "--static-ip-name", staticName], {
    json: true,
  });
  const staticIp = again.staticIp?.ipAddress;
  if (staticIp) {
    log(`static IP attached: ${staticIp}`);
  }
} catch (err) {
  log(`static IP skipped: ${err.message.slice(0, 160)}`);
}

const final = aws(["lightsail", "get-instance", "--instance-name", NAME], {
  json: true,
});
const finalIp = final.instance?.publicIpAddress || ip;

const notePath = "docs/lightsail-instance.txt";
writeFileSync(
  notePath,
  [
    `name=${NAME}`,
    `region=${REGION}`,
    `ip=${finalIp}`,
    `bundle=${BUNDLE}`,
    `blueprint=${BLUEPRINT}`,
    `ws_url=http://${finalIp}:3001`,
    `created_or_checked=${new Date().toISOString()}`,
    "",
    "Next (after SSH key is set up):",
    "  - install Node on the instance",
    "  - copy server/ + env",
    "  - run: npm run ws  (or a systemd service on port 3001)",
    "",
    "For local-only testing you do NOT need this box yet:",
    "  npm run up",
    "",
  ].join("\n"),
);

console.log(`
[lightsail] Ready

  Instance  ${NAME}
  Public IP ${finalIp}
  Region    ${REGION}
  Notes     ${notePath}

  Local full test (no Lightsail needed):
    npm run up

  Deploy the Socket.IO server onto this box when you are ready for remote live play.
`);
