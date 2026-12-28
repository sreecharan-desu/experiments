#!/usr/bin/env node
/**
 * Records a slow Vinisport UBR-style demo video using Playwright.
 * Output: demo/vinisport-ubr-demo.mp4
 */
import { chromium } from "playwright";
import { mkdirSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, "demo");
const BASE = "http://localhost:5173";
const API = "http://localhost:5001";

const ADMIN = { email: "vinirjisportsadmin@gmail.com", password: "VinirjiAdmin@123" };
const PLAYER = { email: "bdp01@gmail.com", password: "bdp01@123" };

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const SLOW = 2800;
const MEDIUM = 1600;

async function loginToken(creds) {
  const res = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(creds),
  });
  const data = await res.json();
  if (!res.ok || !data.token) throw new Error(data.message || "Login failed");
  return { token: data.token, user: data.user };
}

async function injectSession(page, creds) {
  const { token, user } = await loginToken(creds);
  await page.goto(`${BASE}/signin`, { waitUntil: "domcontentloaded" });
  await page.evaluate(({ token: t, user: u }) => {
    localStorage.setItem("token", t);
    localStorage.setItem("user", JSON.stringify(u));
  }, { token, user });
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  await pause(SLOW);
}

async function scrollSlow(page, pixels = 300) {
  await page.mouse.wheel(0, pixels);
  await pause(SLOW);
}

async function clickEvent(page, namePart) {
  const link = page.locator("table a", { hasText: namePart }).first();
  await link.waitFor({ state: "visible", timeout: 20000 });
  await link.scrollIntoViewIfNeeded();
  await pause(MEDIUM);
  await link.click();
  await pause(SLOW);
}

const VIEWPORT = { width: 1920, height: 1080 };

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: {
      dir: OUT_DIR,
      size: VIEWPORT,
    },
  });

  const page = await context.newPage();
  let video;

  try {
    console.log("1/8 Player session...");
    await injectSession(page, PLAYER);

    console.log("2/8 Upcoming events list (all time)...");
    await page.goto(`${BASE}/dashboard?view=leagues&time=all`, { waitUntil: "networkidle" });
    await pause(SLOW);
    await scrollSlow(page, 280);

    console.log("3/8 NWBA fixed partner — participants...");
    await clickEvent(page, "NWBA Ladder");
    await scrollSlow(page, 500);
    await pause(SLOW);

    console.log("4/8 Past events...");
    await page.goto(`${BASE}/dashboard?view=leagues&period=past`, { waitUntil: "networkidle" });
    await pause(SLOW);
    await scrollSlow(page, 200);

    console.log("5/8 Renton — round matches...");
    await clickEvent(page, "Renton Rotary");
    const matchesLink = page.locator("a", { hasText: /Current Round|Round 1/i }).first();
    if (await matchesLink.count()) {
      await pause(MEDIUM);
      await matchesLink.click();
      await pause(SLOW);
      await scrollSlow(page, 650);
      await pause(SLOW);
    }

    console.log("6/8 Admin session...");
    await injectSession(page, ADMIN);

    console.log("7/8 Cambridge — close registration...");
    await page.goto(`${BASE}/dashboard?view=leagues&time=all`, { waitUntil: "networkidle" });
    await pause(MEDIUM);
    await clickEvent(page, "Cambridge Beginner");

    const closeBtn = page.locator("button", { hasText: /Close Registration/i });
    if (await closeBtn.count()) {
      await closeBtn.scrollIntoViewIfNeeded();
      await pause(MEDIUM);
      await closeBtn.click();
      await pause(SLOW * 2);
    }
    await scrollSlow(page, 400);

    console.log("8/8 Final events list...");
    await page.goto(`${BASE}/dashboard?view=leagues`, { waitUntil: "networkidle" });
    await pause(SLOW * 2);

    video = page.video();
    const webmPath = join(OUT_DIR, "vinisport-ubr-demo.webm");
    await page.close();
    await video.saveAs(webmPath);
    await context.close();
  } catch (err) {
    if (!video) video = page.video?.();
    const webmPath = join(OUT_DIR, "vinisport-ubr-demo.webm");
    if (video) {
      await page.close().catch(() => {});
      await video.saveAs(webmPath).catch(() => {});
    } else {
      await page.close().catch(() => {});
    }
    await context.close().catch(() => {});
    throw err;
  } finally {
    await browser.close();
  }

  const webmPath = join(OUT_DIR, "vinisport-ubr-demo.webm");
  if (existsSync(webmPath)) {
    console.log(`WebM saved: ${webmPath}`);

    const mp4Path = join(OUT_DIR, "vinisport-ubr-demo.mp4");
    if (existsSync(webmPath)) {
      try {
        execSync(
          `ffmpeg -y -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${mp4Path}"`,
          { stdio: "pipe" },
        );
        console.log(`MP4 saved: ${mp4Path}`);
      } catch {
        console.log("ffmpeg conversion skipped — use .webm file");
      }
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
