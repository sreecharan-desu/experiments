#!/usr/bin/env node
/**
 * Product demo for Vinirji Chess — hard navigations + paint flushes so
 * Playwright video actually captures each screen (not a frozen last frame).
 *
 *   NODE_PATH=../vinirji/node_modules node scripts/record-product-demo.mjs
 */
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, "demo");
const BASE = process.env.DEMO_BASE || "http://localhost:3000";
const VIEWPORT = { width: 1600, height: 960 };

const require = createRequire(join(ROOT, "package.json"));
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  // Optional sibling install: ../vinirji/node_modules/playwright
  const sibling = join(ROOT, "..", "vinirji", "package.json");
  ({ chromium } = createRequire(sibling)("playwright"));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function glide(page, x, y, steps = 12) {
  await page.mouse.move(x, y, { steps });
}

async function dismissOverlay(page) {
  await page
    .evaluate(() => {
      document.querySelectorAll("nextjs-portal").forEach((el) => el.remove());
    })
    .catch(() => {});
}

/** Force a compositor frame into the video buffer. */
async function paint(page) {
  await dismissOverlay(page);
  await page.evaluate(async () => {
    window.scrollTo(0, 0);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  // JPEG screenshot forces a full paint; discard bytes
  await page.screenshot({ type: "jpeg", quality: 15 }).catch(() => {});
}

async function open(page, path, settle = 1800, ready) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForURL((url) => url.pathname === path || url.pathname.startsWith(path + "/"), {
    timeout: 20000,
  }).catch(() => {});
  if (ready) {
    await page.waitForSelector(ready, { timeout: 20000 }).catch(() => {});
  }
  await paint(page);
  await sleep(settle);
  await paint(page);
}

async function softScroll(page, total = 400, steps = 6) {
  const step = Math.round(total / steps);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, step);
    await sleep(140);
  }
  await paint(page);
  await sleep(500);
}

async function clickBoardSquare(page, fx, fy) {
  const board = page.locator("cg-board").first();
  if ((await board.count()) === 0) return false;
  const box = await board.boundingBox();
  if (!box) return false;
  const x = box.x + box.width * fx;
  const y = box.y + box.height * fy;
  await glide(page, x, y, 14);
  await sleep(160);
  await page.mouse.click(x, y);
  await sleep(450);
  await paint(page);
  return true;
}

async function clickText(page, re, opts = {}) {
  await dismissOverlay(page);
  const loc = page.getByRole("button", { name: re }).first();
  if ((await loc.count()) === 0) return false;
  try {
    await loc.scrollIntoViewIfNeeded().catch(() => {});
    const box = await loc.boundingBox();
    if (box) {
      await glide(page, box.x + box.width / 2, box.y + box.height / 2);
      await sleep(200);
    }
    await loc.click({ timeout: opts.timeout ?? 4000, force: true });
    await sleep(opts.after ?? 1200);
    await paint(page);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  for (const f of readdirSync(OUT_DIR)) {
    if (f.endsWith(".webm") || f.endsWith(".mp4")) {
      try {
        unlinkSync(join(OUT_DIR, f));
      } catch {}
    }
  }

  const browser = await chromium.launch({
    headless: true,
    args: ["--disable-blink-features=AutomationControlled", "--autoplay-policy=no-user-gesture-required"],
  });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    recordVideo: { dir: OUT_DIR, size: VIEWPORT },
    // do NOT reduce motion — can stall scroll/paint into video
  });
  const page = await context.newPage();

  await open(page, "/", 900, "body");

  console.log("01 Home");
  await open(page, "/", 1600, "body");
  await softScroll(page, 320, 5);
  await sleep(900);
  await softScroll(page, 280, 4);
  await sleep(800);

  console.log("02 Play hub");
  await open(page, "/play", 1600, "body");
  await softScroll(page, 220, 4);
  await sleep(1000);

  console.log("03 Vs computer");
  await open(page, "/play/computer", 1800, "cg-board");
  await sleep(800);
  await clickBoardSquare(page, 0.5, 0.8125);
  await clickBoardSquare(page, 0.5, 0.5625);
  await sleep(2000);
  await clickBoardSquare(page, 0.6875, 0.9375);
  await clickBoardSquare(page, 0.6875, 0.6875);
  await sleep(1800);

  console.log("04 Puzzles");
  await open(page, "/puzzles", 1600, "body");
  await softScroll(page, 360, 6);
  await sleep(1000);

  console.log("05 Storm");
  await open(page, "/puzzles/storm", 1600, "body");
  await clickText(page, /start|play|begin/i, { after: 1400 });
  await sleep(1200);

  console.log("06 Daily");
  await open(page, "/puzzles/daily", 1600, "body");
  await softScroll(page, 200, 3);
  await sleep(1000);

  console.log("07 Learn");
  await open(page, "/learn", 1600, "body");
  await softScroll(page, 360, 6);
  await sleep(1000);
  const lesson = page.locator('a[href^="/learn/"]').first();
  if (await lesson.count()) {
    const box = await lesson.boundingBox();
    if (box) {
      await glide(page, box.x + box.width / 2, box.y + box.height / 2);
      await lesson.click();
      await sleep(2000);
      await paint(page);
    }
  }

  console.log("08 Lab");
  await open(page, "/lab", 1600, "body");
  await softScroll(page, 360, 6);
  await sleep(1000);

  console.log("09 Mate storm");
  await open(page, "/lab/vinirji-storm", 1600, "body");
  await clickText(page, /start|storm|play/i, { after: 1400 });
  await sleep(1200);

  console.log("10 Analysis");
  await open(page, "/play/analysis", 1800, "cg-board");
  await clickBoardSquare(page, 0.5, 0.8125);
  await clickBoardSquare(page, 0.5, 0.5625);
  await sleep(1600);

  console.log("11 Profile");
  await open(page, "/profile", 1600, "body");
  await softScroll(page, 280, 5);
  await sleep(1000);

  console.log("12 Teams");
  await open(page, "/teams", 1600, "body");
  await softScroll(page, 240, 4);
  await sleep(1000);

  console.log("13 Home close");
  await open(page, "/", 1400, "body");
  await sleep(1200);

  const video = page.video();
  await context.close();
  await browser.close();
  const webm = await video.path();
  console.log("raw", webm);

  const mp4 = join(OUT_DIR, "vinirji-chess-product-demo.mp4");
  execSync(
    `ffmpeg -y -i "${webm}" -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 19 -movflags +faststart -an "${mp4}"`,
    { stdio: "inherit" },
  );
  try {
    unlinkSync(webm);
  } catch {}

  // Extract probe frames to prove multi-screen capture
  const probe = join(OUT_DIR, "_probe");
  mkdirSync(probe, { recursive: true });
  for (const t of ["00:00:03", "00:00:20", "00:00:40", "00:01:00", "00:01:20"]) {
    const out = join(probe, t.replaceAll(":", "") + ".jpg");
    try {
      execSync(`ffmpeg -y -ss ${t} -i "${mp4}" -frames:v 1 -q:v 4 "${out}"`, { stdio: "pipe" });
      console.log("frame", t, out);
    } catch {
      console.log("frame skip", t);
    }
  }

  console.log("DONE", mp4);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
