import { ensureSchema, sql } from "@/lib/db";
import type { CourseId } from "@/lib/courses";
import type { Video } from "@/lib/videos";

export type LessonProgress = {
  email: string;
  videoId: string;
  courseId: CourseId;
  positionSec: number;
  completedAt: string | null;
  updatedAt: string;
};

function asProgress(row: Record<string, unknown>): LessonProgress | null {
  if (typeof row.email !== "string" || typeof row.video_id !== "string" || typeof row.course_id !== "string") {
    return null;
  }
  return {
    email: row.email,
    videoId: row.video_id,
    courseId: row.course_id as CourseId,
    positionSec: Number(row.position_sec) || 0,
    completedAt: row.completed_at instanceof Date ? row.completed_at.toISOString() : row.completed_at ? String(row.completed_at) : null,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at ?? ""),
  };
}

export async function upsertProgress(input: {
  email: string;
  video: Video;
  positionSec: number;
  completed?: boolean;
  durationSec?: number | null;
}) {
  const email = input.email.trim().toLowerCase();
  if (!email) return;
  const position = Math.max(0, Math.floor(input.positionSec));
  const duration = input.durationSec && input.durationSec > 0 ? input.durationSec : input.video.durationSec;
  const done =
    Boolean(input.completed) || (duration ? position / duration >= 0.9 : false);
  await ensureSchema();
  const query = sql();
  await query`
    INSERT INTO lesson_progress (email, video_id, course_id, position_sec, completed_at, updated_at)
    VALUES (
      ${email},
      ${input.video.id},
      ${input.video.courseId},
      ${position},
      CASE WHEN ${done} THEN now() ELSE NULL END,
      now()
    )
    ON CONFLICT (email, video_id) DO UPDATE SET
      position_sec = excluded.position_sec,
      course_id = excluded.course_id,
      completed_at = CASE
        WHEN lesson_progress.completed_at IS NOT NULL THEN lesson_progress.completed_at
        ELSE excluded.completed_at
      END,
      updated_at = now()
  `;
}

export async function listProgress(email: string): Promise<LessonProgress[]> {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT email, video_id, course_id, position_sec, completed_at, updated_at
    FROM lesson_progress
    WHERE email = ${email.trim().toLowerCase()}
  `;
  return rows.map((row) => asProgress(row as Record<string, unknown>)).filter((row): row is LessonProgress => Boolean(row));
}

export async function getProgress(email: string, videoId: string) {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT email, video_id, course_id, position_sec, completed_at, updated_at
    FROM lesson_progress
    WHERE email = ${email.trim().toLowerCase()} AND video_id = ${videoId}
    LIMIT 1
  `;
  return rows[0] ? asProgress(rows[0] as Record<string, unknown>) : null;
}

export function getContinueTarget(rows: LessonProgress[], videoById: Map<string, Video>) {
  const incomplete = rows
    .filter((row) => !row.completedAt && videoById.get(row.videoId)?.status === "ready")
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  const row = incomplete[0];
  if (!row) return null;
  const video = videoById.get(row.videoId);
  if (!video) return null;
  return { video, progress: row };
}
