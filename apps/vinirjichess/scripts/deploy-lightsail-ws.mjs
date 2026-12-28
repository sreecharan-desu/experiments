#!/usr/bin/env node
/**
 * Copy the Socket.IO server onto the Lightsail box and start it.
 *
 *   npm run lightsail:deploy
 *
 * Prerequisites: npm run lightsail:setup (instance running, port 3001 open).
 * Never prints secret values.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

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
  console.log(`[lightsail-deploy] ${msg}`);
}

function fail(msg) {
  console.error(`[lightsail-deploy] ${msg}`);
  process.exit(1);
}

function aws(args, { json = false } = {}) {
  const r = spawnSync(
    "aws",
    [...args, "--region", REGION, ...(json ? ["--output", "json"] : [])],
    { encoding: "utf8", env: process.env },
  );
  if (r.status !== 0) {
    throw new Error((r.stderr || r.stdout || `aws ${args[0]} failed`).trim());
  }
  const out = (r.stdout || "").trim();
  return json && out ? JSON.parse(out) : out;
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    encoding: "utf8",
    ...opts,
  });
  if (r.status !== 0) {
    throw new Error((r.stderr || r.stdout || `${cmd} failed`).trim().slice(0, 800));
  }
  return r.stdout || "";
}

loadEnvLocal();

const REGION =
  process.env.LIGHTSAIL_REGION || process.env.AWS_DEFAULT_REGION || "ap-south-1";
const NAME = process.env.LIGHTSAIL_INSTANCE_NAME || "vinirjichess-ws";
const REMOTE_DIR = "/home/ubuntu/vinirjichess-ws";

process.env.AWS_DEFAULT_REGION = REGION;
delete process.env.AWS_PROFILE;
delete process.env.AWS_SESSION_TOKEN;

log(`region=${REGION} instance=${NAME}`);

let instance;
try {
  instance = aws(["lightsail", "get-instance", "--instance-name", NAME], {
    json: true,
  }).instance;
} catch (err) {
  fail(`Could not load instance "${NAME}". Run npm run lightsail:setup first. ${err.message.slice(0, 200)}`);
}

const ip = instance?.publicIpAddress;
if (!ip || instance?.state?.name !== "running") {
  fail(`Instance is not running with a public IP (state=${instance?.state?.name || "?"}).`);
}
log(`target ${ip}`);

let access;
try {
  access = aws(
    ["lightsail", "get-instance-access-details", "--instance-name", NAME],
    { json: true },
  ).accessDetails;
} catch (err) {
  fail(`Could not fetch SSH details: ${err.message.slice(0, 240)}`);
}

const username = access.username || "ubuntu";
const work = mkdtempSync(join(tmpdir(), "vinirjichess-ls-"));
const keyPath = join(work, "id_rsa");
writeFileSync(keyPath, access.privateKey.endsWith("\n") ? access.privateKey : `${access.privateKey}\n`);
chmodSync(keyPath, 0o600);

const certPath = join(work, "id_rsa-cert.pub");
const sshBase = [
  "-i",
  keyPath,
  "-o",
  "StrictHostKeyChecking=accept-new",
  "-o",
  "IdentitiesOnly=yes",
  "-o",
  "ConnectTimeout=20",
];
if (access.certKey) {
  writeFileSync(
    certPath,
    access.certKey.endsWith("\n") ? access.certKey : `${access.certKey}\n`,
  );
  sshBase.push("-o", `CertificateFile=${certPath}`);
}

try {
  aws([
    "lightsail",
    "open-instance-public-ports",
    "--instance-name",
    NAME,
    "--port-info",
    "fromPort=3001,toPort=3001,protocol=tcp,cidrs=0.0.0.0/0",
  ]);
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
} catch (err) {
  log(`port open note: ${err.message.slice(0, 120)}`);
}

function ssh(remoteCmd) {
  return run("ssh", [...sshBase, `${username}@${ip}`, remoteCmd]);
}

function scp(local, remote) {
  run("scp", [...sshBase, "-r", local, `${username}@${ip}:${remote}`]);
}

try {
  log("waiting for SSH…");
  let ready = false;
  let lastErr = "";
  for (let i = 0; i < 24; i += 1) {
    try {
      ssh("echo ok");
      ready = true;
      break;
    } catch (err) {
      lastErr = err.message.replace(/[-]{5}BEGIN[\s\S]+?END [A-Z ]+[-]{5}/g, "[key omitted]");
      spawnSync("sleep", ["5"]);
    }
  }
  if (!ready) fail(`SSH did not become ready. ${lastErr.slice(0, 400)}`);

  log("installing Node 20 if needed");
  ssh(
    [
      "set -e",
      "if ! command -v node >/dev/null 2>&1 || ! node -v | grep -q '^v2'; then",
      "  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -",
      "  sudo apt-get install -y nodejs",
      "fi",
      "node -v",
      `mkdir -p ${REMOTE_DIR}`,
    ].join("\n"),
  );

  log("copying server files");
  for (const file of readdirSync("server")) {
    if (file.endsWith(".test.mjs")) continue;
    if (file.endsWith(".mjs") || file === "package.json" || file === "package-lock.json") {
      scp(`server/${file}`, `${REMOTE_DIR}/${file}`);
    }
  }

  const firebasePathEnv = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const firebaseJson =
    process.env.FIREBASE_SERVICE_ACCOUNT ||
    (firebasePathEnv && existsSync(firebasePathEnv)
      ? readFileSync(firebasePathEnv, "utf8")
      : existsSync("firebase-service-account.json")
        ? readFileSync("firebase-service-account.json", "utf8")
        : "");
  if (!firebaseJson) {
    fail("Need FIREBASE_SERVICE_ACCOUNT or firebase-service-account.json for the live server.");
  }
  const firebasePath = join(work, "firebase-service-account.json");
  writeFileSync(firebasePath, firebaseJson);
  scp(firebasePath, `${REMOTE_DIR}/firebase-service-account.json`);

  const envLines = [
    `AWS_REGION=${REGION}`,
    `AWS_ACCESS_KEY_ID=${process.env.AWS_ACCESS_KEY_ID || ""}`,
    `AWS_SECRET_ACCESS_KEY=${process.env.AWS_SECRET_ACCESS_KEY || ""}`,
    `WS_PORT=3001`,
    `WS_ALLOWED_ORIGINS=${process.env.WS_ALLOWED_ORIGINS || "https://www.vinirjichess.org,https://vinirjichess.org,https://vinirjichess.vercel.app"}`,
    `NEXT_PUBLIC_FIREBASE_PROJECT_ID=${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || ""}`,
    `FIREBASE_SERVICE_ACCOUNT_PATH=${REMOTE_DIR}/firebase-service-account.json`,
    `DDB_USERS_TABLE=${process.env.DDB_USERS_TABLE || "Users"}`,
    `DDB_GAMES_TABLE=${process.env.DDB_GAMES_TABLE || "Games"}`,
    `DDB_TOURNAMENTS_TABLE=${process.env.DDB_TOURNAMENTS_TABLE || "Tournaments"}`,
    `DDB_TOURNAMENT_PAIRINGS_TABLE=${process.env.DDB_TOURNAMENT_PAIRINGS_TABLE || "TournamentPairings"}`,
    `DDB_TOURNAMENT_ENTRIES_TABLE=${process.env.DDB_TOURNAMENT_ENTRIES_TABLE || "TournamentEntries"}`,
    `DDB_TEAM_MEMBERS_TABLE=${process.env.DDB_TEAM_MEMBERS_TABLE || "TeamMembers"}`,
    `WS_INTERNAL_SECRET=${process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || ""}`,
    `CRON_SECRET=${process.env.CRON_SECRET || process.env.WS_INTERNAL_SECRET || ""}`,
    `NEXT_PUBLIC_APP_URL=${process.env.NEXT_PUBLIC_APP_URL || ""}`,
    `NODE_OPTIONS=--max-old-space-size=1536`,
  ];
  const envPath = join(work, "ws.env");
  writeFileSync(envPath, `${envLines.join("\n")}\n`);
  scp(envPath, `${REMOTE_DIR}/.env`);

  const unit = `[Unit]
Description=Vinirji Chess live game server
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=${REMOTE_DIR}
EnvironmentFile=${REMOTE_DIR}/.env
ExecStart=/usr/bin/node --env-file=${REMOTE_DIR}/.env ${REMOTE_DIR}/index.mjs
Restart=always
RestartSec=3
LimitNOFILE=65535
MemoryHigh=1400M
MemoryMax=1700M

[Install]
WantedBy=multi-user.target
`;
  const unitPath = join(work, "vinirjichess-ws.service");
  writeFileSync(unitPath, unit);
  scp(unitPath, "/tmp/vinirjichess-ws.service");

  log("npm install + start systemd");
  const startOut = ssh(
    [
      "set -e",
      `cd ${REMOTE_DIR}`,
      "npm install --omit=dev --no-audit --no-fund",
      "sudo mv /tmp/vinirjichess-ws.service /etc/systemd/system/vinirjichess-ws.service",
      "sudo systemctl daemon-reload",
      "sudo systemctl enable vinirjichess-ws",
      "sudo systemctl restart vinirjichess-ws",
      "sleep 2",
      "sudo systemctl is-active vinirjichess-ws",
      "printf 'net.core.somaxconn=8192\\n' | sudo tee /etc/sysctl.d/99-vinirjichess.conf >/dev/null",
      "sudo sysctl -w net.core.somaxconn=8192 >/dev/null",
      "pid=$(systemctl show -p MainPID --value vinirjichess-ws)",
      "echo LIMITS=$(grep 'Max open files' /proc/$pid/limits | awk '{print $4}') somaxconn=$(sysctl -n net.core.somaxconn)",
    ].join("\n"),
  );
  const limitLine = startOut
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.startsWith("LIMITS="));
  if (limitLine) log(limitLine);

  const health = run("curl", ["-fsS", "--max-time", "8", `http://${ip}:3001/health`]).trim();
  log(`health ${health}`);

  const extraHosts = (process.env.WS_TLS_HOSTS || "ws.vinirjichess.org")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  const tlsHosts = [...new Set([`${ip}.sslip.io`, ...extraHosts])];
  const caddyfile = tlsHosts
    .map(
      (host) => `${host} {
	reverse_proxy 127.0.0.1:3001 {
		flush_interval -1
		transport http {
			read_timeout 0
			write_timeout 0
			dial_timeout 10s
		}
	}
}
`,
    )
    .join("\n");
  const caddyPath = join(work, "Caddyfile");
  writeFileSync(caddyPath, caddyfile);
  log(`installing Caddy HTTPS for ${tlsHosts.join(", ")}`);
  try {
    scp(caddyPath, "/tmp/Caddyfile");
    ssh(
      [
        "set -e",
        "if ! command -v caddy >/dev/null 2>&1; then",
        "  sudo apt-get update -qq",
        "  sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gnupg",
        "  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg",
        "  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null",
        "  sudo apt-get update -qq",
        "  sudo apt-get install -y caddy",
        "fi",
        "sudo mv /tmp/Caddyfile /etc/caddy/Caddyfile",
        "sudo systemctl enable caddy",
        "sudo systemctl restart caddy",
      ].join("\n"),
    );
    let httpsHealth = "";
    let liveHost = `${ip}.sslip.io`;
    for (const host of tlsHosts) {
      for (let i = 0; i < (host.endsWith(".sslip.io") ? 12 : 3); i += 1) {
        try {
          httpsHealth = run("curl", [
            "-fsS",
            "--max-time",
            "12",
            `https://${host}/health`,
          ]).trim();
          liveHost = host;
          break;
        } catch {
          spawnSync("sleep", ["5"]);
        }
      }
      if (httpsHealth && liveHost === host) break;
    }
    if (httpsHealth) {
      log(`https health ${httpsHealth}`);
      log(`live server https://${liveHost}`);
    } else {
      log(`HTTPS not ready yet — browsers can still use http://${ip}:3001 from local, not from Vercel https`);
      log(`live server http://${ip}:3001`);
    }
  } catch (err) {
    log(`HTTPS skipped: ${err.message.slice(0, 240)}`);
    log(`live server http://${ip}:3001`);
  }
  log("Set NEXT_PUBLIC_WS_URL to https://ws.vinirjichess.org on Vercel once DNS A record is live.");
} finally {
  rmSync(work, { recursive: true, force: true });
}
