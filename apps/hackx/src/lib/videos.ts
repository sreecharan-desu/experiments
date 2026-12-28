import { cache } from "react";
import { ensureSchema, sql } from "@/lib/db";
import { isCourseId, type CourseId } from "@/lib/courses";
import { memoTtl } from "@/lib/memo";
import { deletePrefix, readR2Config, ringWorkerDoorbell } from "@/lib/r2";
import { logError } from "@/lib/log";
import { parseWeek } from "@/lib/weeks";

export type VideoStatus = "uploading" | "queued" | "processing" | "ready" | "error";

export type Video = {
  id: string;
  courseId: CourseId;
  title: string;
  slug: string;
  isFree: boolean;
  status: VideoStatus;
  sourceKey: string | null;
  hlsPrefix: string | null;
  thumbKey: string | null;
  durationSec: number | null;
  sortOrder: number;
  week: number;
  weekTitle: string | null;
  error: string | null;
  createdAt: string;
  progressPct: number | null;
  progressLabel: string | null;
};

const STATUSES = new Set<VideoStatus>(["uploading", "queued", "processing", "ready", "error"]);
const videoById = memoTtl<Video | null>(20_000);

function asVideo(row: Record<string, unknown>): Video | null {
  const courseId = typeof row.course_id === "string" ? row.course_id : "";
  const status = typeof row.status === "string" && STATUSES.has(row.status as VideoStatus)
    ? (row.status as VideoStatus)
    : null;
  if (!isCourseId(courseId) || !status) return null;
  if (typeof row.id !== "string" || typeof row.title !== "string" || typeof row.slug !== "string") return null;
  return {
    id: row.id,
    courseId,
    title: row.title,
    slug: row.slug,
    isFree: Boolean(row.is_free),
    status,
    sourceKey: typeof row.source_key === "string" ? row.source_key : null,
    hlsPrefix: typeof row.hls_prefix === "string" ? row.hls_prefix : null,
    thumbKey: typeof row.thumb_key === "string" ? row.thumb_key : null,
    durationSec: typeof row.duration_sec === "number" ? row.duration_sec : row.duration_sec ? Number(row.duration_sec) : null,
    sortOrder: typeof row.sort_order === "number" ? row.sort_order : Number(row.sort_order) || 0,
    week: parseWeek(row.week) ?? 1,
    weekTitle: typeof row.week_title === "string" && row.week_title.trim() ? row.week_title : null,
    error: typeof row.error === "string" ? row.error : null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? ""),
    progressPct:
      typeof row.progress_pct === "number"
        ? row.progress_pct
        : row.progress_pct != null
          ? Number(row.progress_pct)
          : null,
    progressLabel: typeof row.progress_label === "string" ? row.progress_label : null,
  };
}

export function slugifyLesson(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function posterSrc(video: Video, kind: "learn" | "admin" = "learn") {
  if (!video.thumbKey && !video.hlsPrefix) return "";
  if (kind === "admin") return `/api/admin/videos/${encodeURIComponent(video.id)}/poster`;
  return `/api/learn/poster?id=${encodeURIComponent(video.id)}`;
}

export const STILL_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function stillObjectKey(videoId: string) {
  return `thumbs/${videoId}/poster.jpg`;
}

async function selectVideos(courseId?: CourseId) {
  const query = sql();
  if (courseId) {
    return query`
      SELECT
        v.id, v.course_id, v.title, v.slug, v.is_free, v.status, v.source_key, v.hls_prefix, v.error,
        v.created_at, v.thumb_key, v.duration_sec, v.sort_order, v.progress_pct, v.progress_label,
        COALESCE(v.week, 1) AS week, w.title AS week_title
      FROM videos v
      LEFT JOIN course_weeks w ON w.course_id = v.course_id AND w.week = COALESCE(v.week, 1)
      WHERE v.course_id = ${courseId}
      ORDER BY COALESCE(v.week, 1) ASC, COALESCE(v.sort_order, 0) ASC, v.created_at ASC
    `;
  }
  return query`
    SELECT
      v.id, v.course_id, v.title, v.slug, v.is_free, v.status, v.source_key, v.hls_prefix, v.error,
      v.created_at, v.thumb_key, v.duration_sec, v.sort_order, v.progress_pct, v.progress_label,
      COALESCE(v.week, 1) AS week, w.title AS week_title
    FROM videos v
    LEFT JOIN course_weeks w ON w.course_id = v.course_id AND w.week = COALESCE(v.week, 1)
    ORDER BY v.course_id ASC, COALESCE(v.week, 1) ASC, COALESCE(v.sort_order, 0) ASC, v.created_at ASC
  `;
}

export async function listVideos(courseId?: CourseId) {
  await ensureSchema();
  const rows = await selectVideos(courseId);
  return rows.map((row) => asVideo(row as Record<string, unknown>)).filter((row): row is Video => Boolean(row));
}

export async function getVideo(id: string) {
  if (!id) return null;
  return videoById.get(id, async () => {
    await ensureSchema();
    const query = sql();
    const rows = await query`
      SELECT
        v.id, v.course_id, v.title, v.slug, v.is_free, v.status, v.source_key, v.hls_prefix, v.error,
        v.created_at, v.thumb_key, v.duration_sec, v.sort_order, v.progress_pct, v.progress_label,
        COALESCE(v.week, 1) AS week, w.title AS week_title
      FROM videos v
      LEFT JOIN course_weeks w ON w.course_id = v.course_id AND w.week = COALESCE(v.week, 1)
      WHERE v.id = ${id}
      LIMIT 1
    `;
    return rows[0] ? asVideo(rows[0] as Record<string, unknown>) : null;
  });
}

export const getVideoBySlug = cache(async (courseId: CourseId, slug: string) => {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT
      v.id, v.course_id, v.title, v.slug, v.is_free, v.status, v.source_key, v.hls_prefix, v.error,
      v.created_at, v.thumb_key, v.duration_sec, v.sort_order, v.progress_pct, v.progress_label,
      COALESCE(v.week, 1) AS week, w.title AS week_title
    FROM videos v
    LEFT JOIN course_weeks w ON w.course_id = v.course_id AND w.week = COALESCE(v.week, 1)
    WHERE v.course_id = ${courseId} AND v.slug = ${slug}
    LIMIT 1
  `;
  return rows[0] ? asVideo(rows[0] as Record<string, unknown>) : null;
});

export async function createVideo(input: {
  id?: string;
  courseId: CourseId;
  title: string;
  slug: string;
  isFree: boolean;
  sourceKey: string;
  thumbKey?: string | null;
  week?: number;
}) {
  await ensureSchema();
  const query = sql();
  const id = input.id ?? crypto.randomUUID();
  const week = parseWeek(input.week) ?? 1;
  await ensureWeek(input.courseId, week);
  const max = await query`
    SELECT COALESCE(MAX(sort_order), 0) AS max
    FROM videos
    WHERE course_id = ${input.courseId} AND COALESCE(week, 1) = ${week}
  `;
  const sortOrder = Number((max[0] as { max?: number } | undefined)?.max ?? 0) + 10;
  await query`
    INSERT INTO videos (id, course_id, title, slug, is_free, status, source_key, thumb_key, sort_order, week, updated_at)
    VALUES (${id}, ${input.courseId}, ${input.title}, ${input.slug}, ${input.isFree}, ${"uploading"}, ${input.sourceKey}, ${input.thumbKey ?? null}, ${sortOrder}, ${week}, now())
  `;
  const video = await getVideo(id);
  if (!video) throw new Error("Failed to create video");
  return video;
}

async function ensureWeek(courseId: CourseId, week: number) {
  const query = sql();
  await query`
    INSERT INTO course_weeks (course_id, week, title)
    VALUES (${courseId}, ${week}, ${""})
    ON CONFLICT (course_id, week) DO NOTHING
  `;
}

export async function setVideoWeek(videoId: string, week: number) {
  const video = await getVideo(videoId);
  if (!video) return null;
  const nextWeek = parseWeek(week);
  if (!nextWeek) throw new Error("Week must be between 1 and 52.");
  if (video.week === nextWeek) return video;
  await ensureSchema();
  await ensureWeek(video.courseId, nextWeek);
  const query = sql();
  const max = await query`
    SELECT COALESCE(MAX(sort_order), 0) AS max
    FROM videos
    WHERE course_id = ${video.courseId} AND COALESCE(week, 1) = ${nextWeek}
  `;
  const sortOrder = Number((max[0] as { max?: number } | undefined)?.max ?? 0) + 10;
  await query`
    UPDATE videos
    SET week = ${nextWeek}, sort_order = ${sortOrder}, updated_at = now()
    WHERE id = ${video.id}
  `;
  videoById.clear(videoId);
  return getVideo(videoId);
}

export async function setWeekTitle(courseId: CourseId, week: number, title: string) {
  const nextWeek = parseWeek(week);
  if (!nextWeek) throw new Error("Week must be between 1 and 52.");
  await ensureSchema();
  const query = sql();
  const cleaned = title.trim().slice(0, 80);
  await query`
    INSERT INTO course_weeks (course_id, week, title)
    VALUES (${courseId}, ${nextWeek}, ${cleaned})
    ON CONFLICT (course_id, week) DO UPDATE SET title = excluded.title
  `;
}

export async function enqueueTranscode(videoId: string) {
  await ensureSchema();
  const query = sql();
  const jobId = crypto.randomUUID();
  await query`
    UPDATE videos
    SET status = ${"queued"}, error = NULL, progress_pct = 0, progress_label = ${"Waiting for worker"}, updated_at = now()
    WHERE id = ${videoId}
  `;
  await query`
    INSERT INTO video_jobs (id, video_id, status)
    VALUES (${jobId}, ${videoId}, ${"queued"})
  `;
  videoById.clear(videoId);
  try {
    await ringWorkerDoorbell();
  } catch (error) {
    // The worker's periodic db sweep still picks the job up.
    logError("videos.doorbell", error);
  }
  return jobId;
}

export async function setVideoStatus(
  videoId: string,
  status: VideoStatus,
  extra: { error?: string | null; hlsPrefix?: string | null } = {},
) {
  await ensureSchema();
  const query = sql();
  const error = extra.error ?? null;
  const hlsPrefix = extra.hlsPrefix ?? null;
  if (hlsPrefix) {
    await query`
      UPDATE videos
      SET status = ${status}, error = ${error}, hls_prefix = ${hlsPrefix}, updated_at = now()
      WHERE id = ${videoId}
    `;
    videoById.clear(videoId);
    return;
  }
  await query`
    UPDATE videos
    SET status = ${status}, error = ${error}, updated_at = now()
    WHERE id = ${videoId}
  `;
  videoById.clear(videoId);
}

export async function setVideoThumb(videoId: string, thumbKey: string) {
  await ensureSchema();
  const query = sql();
  await query`
    UPDATE videos SET thumb_key = ${thumbKey}, updated_at = now() WHERE id = ${videoId}
  `;
  videoById.clear(videoId);
}

export async function reorderVideo(videoId: string, direction: "up" | "down") {
  const video = await getVideo(videoId);
  if (!video) return null;
  const siblings = (await listVideos(video.courseId)).filter((item) => item.week === video.week);
  const index = siblings.findIndex((item) => item.id === videoId);
  const swapWith = direction === "up" ? siblings[index - 1] : siblings[index + 1];
  if (!swapWith || index < 0) return video;
  const query = sql();
  await query`UPDATE videos SET sort_order = ${swapWith.sortOrder}, updated_at = now() WHERE id = ${video.id}`;
  await query`UPDATE videos SET sort_order = ${video.sortOrder}, updated_at = now() WHERE id = ${swapWith.id}`;
  videoById.clear(video.id);
  videoById.clear(swapWith.id);
  return getVideo(videoId);
}

export async function deleteVideo(videoId: string) {
  const video = await getVideo(videoId);
  if (!video) return false;
  await ensureSchema();
  const query = sql();
  if (readR2Config()) {
    await deletePrefix(`masters/${video.id}/`);
    await deletePrefix(`hls/${video.id}/`);
    await deletePrefix(`thumbs/${video.id}/`);
  }
  await query`DELETE FROM lesson_progress WHERE video_id = ${video.id}`;
  await query`DELETE FROM video_jobs WHERE video_id = ${video.id}`;
  await query`DELETE FROM videos WHERE id = ${video.id}`;
  videoById.clear(video.id);
  return true;
}