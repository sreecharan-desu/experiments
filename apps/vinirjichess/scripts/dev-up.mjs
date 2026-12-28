#!/usr/bin/env node
/**
 * One command for local development:
 *
 *   npm run up
 *
 * Fast by default (next dev). For production-mode:
 *   UP_MODE=prod npm run up
 */
import { spawn, execSync, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import net from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import {
  DynamoDBClient,
  ListTablesCommand,
} from "@aws-sdk/client-dynamodb";

const ROOT = process.cwd();
const ENV_FILE = ".env.local";
const DDB_URL = process.env.DDB_ENDPOINT || "http://localhost:7777";
const WEB_PORT = Number(process.env.PORT || 3000);
const WS_PORT = Number(process.env.WS_PORT || 3001);
const PROD = process.env.UP_MODE === "prod";
const COLIMA_SOCK = join(homedir(), ".colima/default/docker.sock");
const TOOLS_DIR = join(ROOT, ".tools");
const DDB_JAR_DIR = join(TOOLS_DIR, "dynamodb-local");
const DDB_JAR = join(DDB_JAR_DIR, "DynamoDBLocal.jar");
const DDB_ZIP_URL =
  "https://d1ni2b6xgvw0s0.cloudfront.net/v2.x/dynamodb_local_latest.zip";

const children = [];
let shuttingDown = false;

function log(step, msg) {
  console.log(`\x1b[36m[up:${step}]\x1b[0m ${msg}`);
}

function fail(msg) {
  console.error(`\x1b[31m[up]\x1b[0m ${msg}`);
  shuttingDown = true;
  for (const child of children) {
    try {
      child.kill("SIGTERM");
    } catch {
      // gone
    }
  }
  process.exit(1);
}

function run(cmd, opts = {}) {
  return execSync(cmd, {
    cwd: ROOT,
    stdio: opts.silent ? "pipe" : "inherit",
    encoding: "utf8",
    env: { ...process.env, ...opts.env },
    shell: true,
  });
}

function which(bin) {
  try {
    return run(`command -v ${bin}`, { silent: true }).trim();
  } catch {
    return "";
  }
}

/** Capture stdout+stderr — Colima logs status on stderr. */
function runCapture(cmd) {
  try {
    return execSync(cmd, {
      cwd: ROOT,
      encoding: "utf8",
      shell: true,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    return `${err.stdout || ""}${err.stderr || ""}${err.message || ""}`;
  }
}

function ddbPort() {
  try {
    return Number(new URL(DDB_URL).port || 7777);
  } catch {
    return 7777;
  }
}

function dockerReady() {
  try {
    execFileSync("docker", ["ps", "-q"], {
      stdio: "pipe",
      env: process.env,
      timeout: 5000,
    });
    return true;
  } catch {
    return false;
  }
}

function configureDockerClient() {
  delete process.env.DOCKER_HOST;
  try {
    run("docker context use colima", { silent: true });
  } catch {
    if (existsSync(COLIMA_SOCK)) {
      process.env.DOCKER_HOST = `unix://${COLIMA_SOCK}`;
    }
  }
}

function colimaRunning() {
  const out = runCapture("colima status 2>&1");
  return /is running/i.test(out);
}

/** Host socket often dies while Colima still says "running". Force rebind. */
async function ensureDocker() {
  configureDockerClient();
  if (dockerReady()) {
    log("docker", "ready");
    return true;
  }

  if (!which("colima")) {
    log("docker", "Colima not installed — using Java DynamoDB");
    return false;
  }

  if (colimaRunning()) {
    log("docker", "Colima up but Docker socket dead — restarting…");
    try {
      run("colima stop");
    } catch {
      // continue
    }
    await sleep(1000);
  } else {
    log("docker", "starting Colima…");
  }

  try {
    run("colima start");
  } catch {
    log("docker", "colima start failed — using Java DynamoDB");
    return false;
  }

  configureDockerClient();
  for (let i = 0; i < 45; i += 1) {
    if (dockerReady()) {
      log("docker", "ready");
      return true;
    }
    await sleep(1000);
  }

  log("docker", "still unavailable — using Java DynamoDB");
  return false;
}

function composeUp() {
  const bin = which("docker-compose") ? "docker-compose" : "docker compose";
  run(`${bin} up -d dynamodb-local`);
}

async function downloadDynamoJar() {
  if (existsSync(DDB_JAR)) return;
  if (!which("java")) {
    fail(
      "Need Docker/Colima or Java. Install: brew install colima docker docker-compose   OR   brew install openjdk@17",
    );
  }
  if (!which("curl") || !which("unzip")) {
    fail("Need curl and unzip to download DynamoDB Local.");
  }

  mkdirSync(DDB_JAR_DIR, { recursive: true });
  const zipPath = join(DDB_JAR_DIR, "dynamodb_local_latest.zip");
  log("db", "downloading DynamoDB Local (one-time, ~100MB)…");

  // curl is far more reliable than undici fetch on flaky networks
  let ok = false;
  for (let i = 1; i <= 3; i += 1) {
    try {
      run(
        `curl -L --fail --retry 3 --retry-delay 2 -o "${zipPath}" "${DDB_ZIP_URL}"`,
        { silent: true },
      );
      ok = true;
      break;
    } catch {
      log("db", `download attempt ${i}/3 failed…`);
      await sleep(1500);
    }
  }
  if (!ok) fail("Could not download DynamoDB Local. Check network and retry.");

  run(`unzip -o "${zipPath}" -d "${DDB_JAR_DIR}"`, { silent: true });
  if (!existsSync(DDB_JAR)) fail("DynamoDBLocal.jar missing after unzip.");
  log("db", "jar ready");
}

function startDynamoJar() {
  const port = ddbPort();
  const dataDir = join(DDB_JAR_DIR, "data");
  mkdirSync(dataDir, { recursive: true });
  const libPath = join(DDB_JAR_DIR, "DynamoDBLocal_lib");

  log("db", `starting DynamoDB Local (Java) :${port}`);
  const child = spawn(
    "java",
    [
      `-Djava.library.path=${libPath}`,
      "-jar",
      DDB_JAR,
      "-sharedDb",
      "-dbPath",
      dataDir,
      "-port",
      String(port),
    ],
    { cwd: DDB_JAR_DIR, env: process.env, stdio: ["ignore", "pipe", "pipe"] },
  );
  children.push(child);
  const pipe = (stream) => (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) process[stream].write(`\x1b[90m[ddb]\x1b[0m ${line}\n`);
    }
  };
  child.stdout.on("data", pipe("stdout"));
  child.stderr.on("data", pipe("stderr"));
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    if (code === 0 || signal === "SIGTERM" || signal === "SIGINT") return;
    fail(`DynamoDB Local exited (${code ?? signal})`);
  });
}

async function waitForDynamoApi(attempts = 60) {
  const client = new DynamoDBClient({
    region: process.env.AWS_REGION || "us-east-1",
    endpoint: DDB_URL,
    credentials: { accessKeyId: "local", secretAccessKey: "local" },
  });
  for (let i = 0; i < attempts; i += 1) {
    try {
      await client.send(new ListTablesCommand({}));
      return true;
    } catch {
      if (attempts > 5 && (i === 0 || (i + 1) % 5 === 0)) {
        log("db", `waiting for API… (${i + 1}/${attempts})`);
      }
      await sleep(500);
    }
  }
  return false;
}

async function ensureDynamo() {
  if (await waitForDynamoApi(2)) {
    log("db", "already up");
    return "existing";
  }

  freePort(ddbPort());
  const dockerOk = await ensureDocker();

  if (dockerOk) {
    try {
      log("db", "starting DynamoDB (Docker)…");
      composeUp();
      if (await waitForDynamoApi()) {
        log("db", "ready");
        return "docker";
      }
    } catch (err) {
      log("db", `Docker failed: ${String(err.message || err).slice(0, 100)}`);
    }
  }

  await downloadDynamoJar();
  startDynamoJar();
  if (!(await waitForDynamoApi())) fail(`DynamoDB not reachable at ${DDB_URL}`);
  log("db", "ready");
  return "java";
}

function freePort(port) {
  try {
    const pids = run(`lsof -tiTCP:${port} -sTCP:LISTEN`, { silent: true })
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!pids.length) return;
    log("ports", `freeing :${port}`);
    for (const pid of pids) {
      try {
        process.kill(Number(pid), "SIGKILL");
      } catch {
        // gone
      }
    }
  } catch {
    // nothing
  }
}


/** Like spawnLabeled, but respawns on crash instead of tearing down the stack.
 *  The live server is required for Accept → /play/live; a single crash should
 *  not leave Next running against a dead :3001. */
function spawnRestarting(label, command, args) {
  let child;
  let crashes = 0;
  const start = () => {
    child = spawn(command, args, {
      cwd: ROOT,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    children.push(child);
    const prefix = (stream) => (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/)) {
        if (line) process[stream].write(`\x1b[90m[${label}]\x1b[0m ${line}\n`);
      }
    };
    child.stdout.on("data", prefix("stdout"));
    child.stderr.on("data", prefix("stderr"));
    child.on("exit", (code, signal) => {
      // Drop from children so shutdown does not double-kill a dead pid.
      const idx = children.indexOf(child);
      if (idx >= 0) children.splice(idx, 1);
      if (shuttingDown) return;
      if (code === 0 || signal === "SIGTERM" || signal === "SIGINT") return;
      crashes += 1;
      const delay = Math.min(8_000, 500 * 2 ** Math.min(crashes, 4));
      console.error(
        `\x1b[31m[up]\x1b[0m ${label} exited (${code ?? signal}); restarting in ${delay}ms…`,
      );
      setTimeout(start, delay);
    });
  };
  start();
  return () => child;
}

function spawnLabeled(label, command, args) {
  const child = spawn(command, args, {
    cwd: ROOT,
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(child);
  const prefix = (stream) => (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) process[stream].write(`\x1b[90m[${label}]\x1b[0m ${line}\n`);
    }
  };
  child.stdout.on("data", prefix("stdout"));
  child.stderr.on("data", prefix("stderr"));
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    if (code === 0 || signal === "SIGTERM" || signal === "SIGINT") return;
    console.error(`\x1b[31m[up]\x1b[0m ${label} exited (${code ?? signal})`);
    shutdown(1);
  });
  return child;
}

function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host }, () => {
      socket.end();
      resolve(true);
    });
    socket.setTimeout(400);
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function waitForPort(port, { attempts = 80, label } = {}) {
  for (let i = 0; i < attempts; i += 1) {
    if (await portOpen(port)) return true;
    if (label && i > 0 && (i + 1) % 8 === 0) {
      log(label, `waiting for :${port} (${i + 1}/${attempts})…`);
    }
    await sleep(250);
  }
  return false;
}

/**
 * Probe a URL without cancelling the request. Aborting an in-flight Next
 * compile (especially `/`) leaves Turbopack wedged: TCP accepts, pages hang.
 */
async function waitForHttp(url, { attempts = 60, label } = {}) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) return true;
    } catch {
      // not listening yet
    }
    if (label && i > 0 && (i + 1) % 4 === 0) {
      log(label, `waiting for ${url} (${i + 1}/${attempts})…`);
    }
    await sleep(500);
  }
  return false;
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  log("stop", "shutting down…");
  for (const child of children) {
    try {
      child.kill("SIGTERM");
    } catch {
      // gone
    }
  }
  setTimeout(() => process.exit(code), 600).unref();
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

async function main() {
  if (!existsSync(ENV_FILE)) {
    fail(`Missing ${ENV_FILE}. Copy .env.example and fill it in first.`);
  }
  if (!existsSync("node_modules")) {
    log("npm", "installing dependencies…");
    run("npm install");
  }

  log("ports", `clearing :${WEB_PORT} and :${WS_PORT}…`);
  freePort(WEB_PORT);
  freePort(WS_PORT);

  await ensureDynamo();

  log("db", "ensuring tables…");
  run("node --env-file=.env.local scripts/create-local-tables.mjs");

  if (existsSync("scripts/seed-puzzles.mjs")) {
    try {
      run("node --env-file=.env.local scripts/seed-puzzles.mjs", { silent: true });
    } catch {
      // ok
    }
  }

  log("ws", `starting :${WS_PORT}…`);
  spawnRestarting("ws", "npm", ["run", "ws"]);
  const wsHealth = `http://localhost:${WS_PORT}/health`;
  if (!(await waitForHttp(wsHealth))) fail(`WS not healthy at ${wsHealth}`);

  if (PROD) {
    log("web", "production build…");
    run("npm run build");
    log("web", `starting :${WEB_PORT}…`);
    spawnLabeled("web", "npm", ["run", "start"]);
  } else {
    const devDir = join(ROOT, ".next", "dev");
    if (existsSync(devDir)) {
      log("web", "clearing stale Next cache…");
      rmSync(devDir, { recursive: true, force: true });
    }
    log("web", `starting Next.js dev :${WEB_PORT}…`);
    spawnLabeled("web", "npm", ["run", "dev"]);
  }

  const appUrl = `http://localhost:${WEB_PORT}`;
  const healthUrl = `http://127.0.0.1:${WEB_PORT}/api/health`;
  log("web", `waiting for :${WEB_PORT} …`);
  if (!(await waitForPort(WEB_PORT, { label: "web" }))) {
    fail(`Next.js did not listen on :${WEB_PORT}`);
    return;
  }
  log("web", `waiting for ${healthUrl} …`);
  if (!(await waitForHttp(healthUrl, { attempts: 40, label: "web" }))) {
    fail(`App not ready at ${healthUrl}`);
    return;
  }

  console.log(`
\x1b[32mVinirji Chess is up\x1b[0m

  App   ${appUrl}
  Live  ${wsHealth}
  DB    ${DDB_URL}

  Ctrl+C to stop.
`);
}

main().catch((err) => {
  console.error(err);
  shutdown(1);
});
