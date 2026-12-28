/**
 * Free ffmpeg → HLS worker. Run one process per VM (the two Oracle 1GB micros
 * can both poll the same queue). Never on Vercel. ffmpeg + ffprobe on PATH.
 *
 * Two 1GB boxes: one job at a time each. Sequential rungs, 1 thread, cap at 720p.
 * Do not keep LLM weights loaded on the same machine.
 *
 *   npm ci
 *   node --env-file=.env.local worker/transcode.mjs
 */
import { spawn } from "node:child_process";
import {
  createReadStream,
  createWriteStream,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { neon } from "@neondatabase/serverless";

const POLL_MS = Number(process.env.WORKER_POLL_MS || 5000);
// Idle polling hits R2 only, so Neon can scale to zero. The db is checked when the
// doorbell object changes, plus a slow safety sweep for jobs queued without a ring.
const DOORBELL_KEY = "worker/doorbell";
const DB_SWEEP_MS = Number(process.env.WORKER_DB_SWEEP_MS || 6 * 60 * 60 * 1000);
const WORKER_ID = process.env.WORKER_ID || os.hostname();
const TOTAL_MB = Math.round(os.totalmem() / 1024 / 1024);
const MICRO = TOTAL_MB > 0 && TOTAL_MB <= 1536;
const THREADS = Number(process.env.WORKER_THREADS || (MICRO ? 1 : 2));
const MAX_HEIGHT = Number(process.env.WORKER_MAX_HEIGHT || (MICRO ? 720 : 1080));
const PRESET = process.env.WORKER_PRESET || (MICRO ? "ultrafast" : "veryfast");

const RUNGS = [
  { name: "360p", height: 360, vbr: "800k", abr: "96k", bandwidth: 800000 },
  { name: "720p", height: 720, vbr: "1800k", abr: "96k", bandwidth: 2000000 },
  { name: "1080p", height: 1080, vbr: "5000k", abr: "160k", bandwidth: 5500000 },
];

function env(name) {
  const value = (process.env[name] || "").trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).trim();
  }
  return value;
}

function neonUrl() {
  const raw = env("NEON") || env("DATABASE_URL");
  if (!raw) throw new Error("NEON is not set");
  const url = new URL(raw);
  url.searchParams.delete("channel_binding");
  return url.toString();
}

function loadEnvFile() {
  const file = path.join(process.cwd(), ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const eq = trimmed.indexOf("=");
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1);
    if (key) process.env[key] = value;
  }
}

function r2Ready() {
  return Boolean(
    (env("R2_ACCOUNT_ID") || env("R2_ENDPOINT")) &&
      env("R2_ACCESS_KEY_ID") &&
      env("R2_SECRET_ACCESS_KEY") &&
      env("R2_BUCKET"),
  );
}

function r2() {
  const accountId = env("R2_ACCOUNT_ID");
  const accessKeyId = env("R2_ACCESS_KEY_ID");
  const secretAccessKey = env("R2_SECRET_ACCESS_KEY");
  const bucket = env("R2_BUCKET");
  const endpoint = env("R2_ENDPOINT") || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("R2 env is incomplete");
  }
  return {
    bucket,
    client: new S3Client({
      region: "auto",
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    }),
  };
}

let sql;
let storage;

function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "inherit", "inherit"] });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited ${code}`));
    });
  });
}

function capture(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (chunk) => {
      out += chunk;
    });
    child.stderr.on("data", (chunk) => {
      err += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(out.trim());
      else reject(new Error(err || `${cmd} exited ${code}`));
    });
  });
}

function contentTypeFor(file) {
  if (file.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
  if (file.endsWith(".m4s")) return "video/iso.segment";
  if (file.endsWith(".mp4")) return "video/mp4";
  if (file.endsWith(".jpg") || file.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

async function download(key, dest) {
  const object = await storage.client.send(
    new GetObjectCommand({ Bucket: storage.bucket, Key: key }),
  );
  const body = object.Body;
  if (!body) throw new Error(`Empty object ${key}`);
  if (typeof body.pipe === "function") {
    await pipeline(body, createWriteStream(dest));
    return;
  }
  if (typeof body.transformToWebStream === "function") {
    await pipeline(Readable.fromWeb(body.transformToWebStream()), createWriteStream(dest));
    return;
  }
  await pipeline(Readable.fromWeb(body), createWriteStream(dest));
}

async function uploadDir(dir, prefix, onFile) {
  const names = readdirSync(dir).filter((name) => statSync(path.join(dir, name)).isFile());
  let i = 0;
  for (const name of names) {
    const file = path.join(dir, name);
    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: `${prefix}${name}`,
        Body: createReadStream(file),
        ContentType: contentTypeFor(name),
      }),
    );
    i += 1;
    if (onFile) await onFile(i, names.length);
  }
}

async function sourceDuration(file) {
  const raw = await capture("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);
  const duration = Number(raw.split(/\n/)[0]);
  return Number.isFinite(duration) && duration > 0 ? Math.round(duration) : null;
}

async function writePoster(input, dest) {
  const offsets = ["1", "0.3", "0"];
  let lastError = null;
  for (const ss of offsets) {
    try {
      await run(
        "ffmpeg",
        [
          "-y",
          "-hide_banner",
          "-loglevel",
          "error",
          "-ss",
          ss,
          "-i",
          input,
          "-frames:v",
          "1",
          "-vf",
          "scale=1280:-2:flags=fast_bilinear",
          "-q:v",
          "3",
          dest,
        ],
        path.dirname(dest),
      );
      if (existsSync(dest) && statSync(dest).size > 0) return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("Could not write poster");
}

async function sourceHeight(file) {
  const raw = await capture("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=height",
    "-of",
    "csv=p=0",
    file,
  ]);
  const height = Number(raw.split(/\n/)[0]);
  return Number.isFinite(height) && height > 0 ? height : 1080;
}

function pickRungs(sourceH) {
  const cap = Math.min(sourceH, MAX_HEIGHT);
  let rungs = RUNGS.filter((rung) => rung.height <= cap);
  if (rungs.length === 0) rungs = [{ ...RUNGS[0], height: cap }];
  return rungs;
}

async function transcode(input, outDir, onRung) {
  const height = await sourceHeight(input);
  const rungs = pickRungs(height);
  const duration = await sourceDuration(input);

  for (let i = 0; i < rungs.length; i++) {
    const rung = rungs[i];
    const buf = rung.vbr.replace("k", "");
    if (onRung) await onRung(i, rungs.length, 0, duration, rung.name);
    await encodeRung(input, outDir, rung, async (sec) => {
      if (onRung) await onRung(i, rungs.length, sec, duration, rung.name);
    });
  }

  const master = [
    "#EXTM3U",
    "#EXT-X-VERSION:7",
    ...rungs.flatMap((rung) => [
      `#EXT-X-STREAM-INF:BANDWIDTH=${rung.bandwidth},RESOLUTION=${Math.round((rung.height * 16) / 9)}x${rung.height},NAME="${rung.name}",CODECS="avc1.4d401f,mp4a.40.2"`,
      `${rung.name}.m3u8`,
    ]),
    "",
  ].join("\n");
  writeFileSync(path.join(outDir, "master.m3u8"), master);
  return duration;
}

function encodeRung(input, outDir, rung, onTime) {
  const buf = rung.vbr.replace("k", "");
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-progress",
        "pipe:1",
        "-nostats",
        "-threads",
        String(THREADS),
        "-i",
        input,
        "-vf",
        `scale=-2:${rung.height}:flags=fast_bilinear`,
        "-filter_threads",
        String(THREADS),
        "-c:v",
        "libx264",
        "-preset",
        PRESET,
        "-tune",
        "fastdecode",
        "-pix_fmt",
        "yuv420p",
        "-b:v",
        rung.vbr,
        "-maxrate",
        rung.vbr,
        "-bufsize",
        `${Math.max(Number(buf) * 2, 1600)}k`,
        "-x264-params",
        `threads=${THREADS}:sliced-threads=0:sync-lookahead=0:rc-lookahead=10`,
        "-c:a",
        "aac",
        "-ac",
        "2",
        "-b:a",
        rung.abr,
        "-force_key_frames",
        "expr:gte(t,n_forced*2)",
        "-hls_time",
        "2",
        "-hls_playlist_type",
        "vod",
        "-hls_segment_type",
        "fmp4",
        "-hls_flags",
        "independent_segments",
        "-hls_fmp4_init_filename",
        `${rung.name}_init.mp4`,
        "-hls_segment_filename",
        `${rung.name}_%03d.m4s`,
        `${rung.name}.m3u8`,
      ],
      { cwd: outDir, stdio: ["ignore", "pipe", "inherit"] },
    );
    let rest = "";
    child.stdout.on("data", (chunk) => {
      rest += chunk.toString();
      const lines = rest.split(/\r?\n/);
      rest = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("out_time_ms=")) continue;
        const ms = Number(line.slice("out_time_ms=".length));
        if (Number.isFinite(ms) && onTime) void onTime(ms / 1000);
      }
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}`));
    });
  });
}

async function readDoorbell() {
  try {
    const head = await storage.client.send(new HeadObjectCommand({ Bucket: storage.bucket, Key: DOORBELL_KEY }));
    return head.ETag || String(head.LastModified?.getTime() ?? "");
  } catch (error) {
    if (error?.name === "NotFound" || error?.$metadata?.httpStatusCode === 404) return "";
    throw error;
  }
}

async function claimJob() {
  const claimed = await sql`
    UPDATE video_jobs
    SET status = 'running', started_at = now()
    WHERE id = (
      SELECT id FROM video_jobs
      WHERE status = 'queued'
      ORDER BY created_at
      LIMIT 1
    )
    AND status = 'queued'
    RETURNING id, video_id
  `;
  return claimed[0] ?? null;
}

async function setProgress(videoId, pct, label) {
  const n = Math.max(0, Math.min(100, Math.round(pct)));
  try {
    await sql`
      UPDATE videos
      SET progress_pct = ${n}, progress_label = ${label}, updated_at = now()
      WHERE id = ${videoId}
    `;
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        scope: "worker.progress",
        worker: WORKER_ID,
        videoId,
        message: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}

function throttleProgress(videoId) {
  let last = 0;
  let lastLabel = "";
  let lastAt = 0;
  return async (pct, label) => {
    const now = Date.now();
    if (label === lastLabel && pct < last + 2 && now - lastAt < 1500) return;
    last = pct;
    lastLabel = label;
    lastAt = now;
    await setProgress(videoId, pct, label);
  };
}

async function tick() {
  const claimed = await claimJob();
  if (!claimed) return false;

  const jobId = claimed.id;
  const videoId = claimed.video_id;
  const report = throttleProgress(videoId);
  const videos = await sql`
    SELECT id, source_key FROM videos WHERE id = ${videoId} LIMIT 1
  `;
  const video = videos[0];
  if (!video?.source_key) {
    await fail(jobId, videoId, "Missing source object");
    return true;
  }

  const work = path.join(os.tmpdir(), `hackx-${WORKER_ID}-${videoId}`);
  mkdirSync(work, { recursive: true });
  const input = path.join(work, "source");
  const outDir = path.join(work, "hls");
  mkdirSync(outDir, { recursive: true });

  try {
    await sql`UPDATE videos SET status = 'processing', error = NULL, updated_at = now() WHERE id = ${videoId}`;
    await report(4, "Starting");
    console.log(JSON.stringify({ level: "info", scope: "worker.start", worker: WORKER_ID, videoId, jobId, ramMb: TOTAL_MB, maxHeight: MAX_HEIGHT }));
    await report(8, "Downloading source");
    await download(video.source_key, input);
    await report(18, "Source on disk");
    try {
      await report(20, "Poster");
      await writePoster(input, path.join(outDir, "poster.jpg"));
    } catch (error) {
      console.error(JSON.stringify({ level: "error", scope: "worker.poster", worker: WORKER_ID, videoId, message: error instanceof Error ? error.message : String(error) }));
    }
    const durationSec = await transcode(input, outDir, async (rungIndex, rungCount, sec, duration, name) => {
      const span = 50 / rungCount;
      const within = duration > 0 ? Math.min(1, sec / duration) : 0;
      const pct = 22 + rungIndex * span + within * span;
      await report(pct, `Encoding ${name}`);
    });
    try {
      unlinkSync(input);
    } catch {
      /* still uploading HLS */
    }
    const prefix = `hls/${videoId}/`;
    await report(74, "Uploading HLS");
    await uploadDir(outDir, prefix, async (done, total) => {
      const pct = 74 + (total ? (done / total) * 24 : 0);
      await report(pct, `Uploading HLS ${done}/${total}`);
    });
    const posterFile = path.join(outDir, "poster.jpg");
    const posterKey = existsSync(posterFile) && statSync(posterFile).size > 0 ? `${prefix}poster.jpg` : null;
    const saved = await sql`
      UPDATE videos
      SET
        status = 'ready',
        hls_prefix = ${prefix},
        error = NULL,
        duration_sec = ${durationSec},
        thumb_key = COALESCE(NULLIF(thumb_key, ''), ${posterKey}),
        updated_at = now()
      WHERE id = ${videoId}
      RETURNING id
    `;
    try {
      await setProgress(videoId, 100, null);
    } catch {
      /* progress columns may not exist yet */
    }
    await sql`
      UPDATE video_jobs
      SET status = 'done', finished_at = now(), error = NULL
      WHERE id = ${jobId}
    `;
    if (!saved[0]) {
      console.log(JSON.stringify({ level: "info", scope: "worker.skipped", worker: WORKER_ID, videoId, jobId, reason: "deleted" }));
    } else {
      console.log(JSON.stringify({ level: "info", scope: "worker.done", worker: WORKER_ID, videoId, jobId }));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(JSON.stringify({ level: "error", scope: "worker.job", worker: WORKER_ID, videoId, jobId, message }));
    await fail(jobId, videoId, message);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  return true;
}

async function objectExists(key) {
  try {
    await storage.client.send(new HeadObjectCommand({ Bucket: storage.bucket, Key: key }));
    return true;
  } catch (error) {
    const status = error?.$metadata?.httpStatusCode;
    if (status === 404 || error?.name === "NotFound" || error?.Code === "NotFound") return false;
    throw error;
  }
}

async function repairPoster(videoId) {
  loadEnvFile();
  sql = neon(neonUrl());
  storage = r2();
  const videos = await sql`
    SELECT id, source_key, hls_prefix, thumb_key FROM videos WHERE id = ${videoId} LIMIT 1
  `;
  const video = videos[0];
  if (!video) throw new Error(`No video ${videoId}`);
  const prefix = video.hls_prefix || `hls/${videoId}/`;
  const destKey = `${prefix}poster.jpg`;
  if (await objectExists(destKey)) {
    await sql`
      UPDATE videos
      SET thumb_key = COALESCE(NULLIF(thumb_key, ''), ${destKey}), updated_at = now()
      WHERE id = ${videoId}
    `;
    console.log(JSON.stringify({ level: "info", scope: "worker.poster.repair", videoId, destKey, existed: true }));
    return;
  }
  if (!video.source_key) throw new Error("Missing source object");
  const work = path.join(os.tmpdir(), `hackx-poster-${videoId}`);
  mkdirSync(work, { recursive: true });
  const input = path.join(work, "source");
  const dest = path.join(work, "poster.jpg");
  try {
    await download(video.source_key, input);
    await writePoster(input, dest);
    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: destKey,
        Body: createReadStream(dest),
        ContentType: "image/jpeg",
      }),
    );
    await sql`
      UPDATE videos
      SET thumb_key = COALESCE(NULLIF(thumb_key, ''), ${destKey}), updated_at = now()
      WHERE id = ${videoId}
    `;
    console.log(JSON.stringify({ level: "info", scope: "worker.poster.repair", videoId, destKey, existed: false }));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function fail(jobId, videoId, message) {
  await sql`
    UPDATE videos
    SET status = 'error', error = ${message}, updated_at = now()
    WHERE id = ${videoId}
  `;
  await sql`
    UPDATE video_jobs
    SET status = 'error', finished_at = now(), error = ${message}
    WHERE id = ${jobId}
  `;
}

async function main() {
  loadEnvFile();
  if (process.argv[2] === "repair-poster") {
    const videoId = (process.argv[3] || "").trim();
    if (!videoId) throw new Error("repair-poster needs a video id");
    await repairPoster(videoId);
    return;
  }
  await capture("ffmpeg", ["-version"]);
  await capture("ffprobe", ["-version"]);
  while (!env("NEON") && !env("DATABASE_URL")) {
    loadEnvFile();
    console.log(JSON.stringify({ level: "info", scope: "worker.wait", worker: WORKER_ID, waiting: "NEON" }));
    await new Promise((resolve) => setTimeout(resolve, 15000));
  }
  sql = neon(neonUrl());
  while (!r2Ready()) {
    loadEnvFile();
    console.log(JSON.stringify({ level: "info", scope: "worker.wait", worker: WORKER_ID, waiting: "R2" }));
    await new Promise((resolve) => setTimeout(resolve, 15000));
  }
  storage = r2();
  console.log(
    JSON.stringify({
      level: "info",
      scope: "worker.ready",
      worker: WORKER_ID,
      ramMb: TOTAL_MB,
      micro: MICRO,
      threads: THREADS,
      maxHeight: MAX_HEIGHT,
      preset: PRESET,
    }),
  );
  let lastBell = await readDoorbell().catch(() => "");
  let lastDbCheck = 0;
  let busy = true;
  while (true) {
    try {
      if (!busy) {
        const bell = await readDoorbell();
        const rang = bell !== lastBell;
        lastBell = bell;
        if (!rang && Date.now() - lastDbCheck < DB_SWEEP_MS) {
          await new Promise((resolve) => setTimeout(resolve, POLL_MS));
          continue;
        }
      }
      lastDbCheck = Date.now();
      const worked = await tick();
      busy = worked;
      if (!worked) await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ level: "error", scope: "worker.loop", worker: WORKER_ID, message }));
      // don't keep hitting the db on errors (e.g. neon quota); fall back to doorbell + sweep
      busy = false;
      lastDbCheck = Date.now();
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
