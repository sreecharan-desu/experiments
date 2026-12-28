import { ensureSchema, sql } from "@/lib/db";
import type { CourseId } from "@/lib/courses";

/** Three visible levels: comment, reply, reply to a reply. */
export const MAX_COMMENT_DEPTH = 2;
export const MAX_COMMENT_LENGTH = 2000;
const MAX_COMMENTS_PER_LESSON = 500;

export type LessonComment = {
  id: string;
  parentId: string | null;
  depth: number;
  body: string;
  authorName: string;
  authorImage: string | null;
  authorIsAdmin: boolean;
  mine: boolean;
  deleted: boolean;
  likeCount: number;
  likedByMe: boolean;
  createdAt: string;
  editedAt: string | null;
};

function iso(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : null;
}

function asComment(row: Record<string, unknown>, viewerEmail: string): LessonComment | null {
  if (typeof row.id !== "string") return null;
  const deleted = Boolean(row.deleted_at);
  const email = typeof row.email === "string" ? row.email : "";
  return {
    id: row.id,
    parentId: typeof row.parent_id === "string" ? row.parent_id : null,
    depth: Number(row.depth) || 0,
    body: deleted ? "" : String(row.body ?? ""),
    authorName: deleted ? "" : String(row.author_name ?? "") || "Student",
    authorImage: deleted ? null : typeof row.author_image === "string" ? row.author_image : null,
    authorIsAdmin: !deleted && Boolean(row.author_is_admin),
    mine: Boolean(viewerEmail) && email === viewerEmail,
    deleted,
    likeCount: Number(row.like_count) || 0,
    likedByMe: Boolean(row.liked_by_me),
    createdAt: iso(row.created_at) ?? "",
    editedAt: iso(row.edited_at),
  };
}

export function normalizeBody(input: unknown) {
  if (typeof input !== "string") return "";
  return input.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_COMMENT_LENGTH);
}

export async function listComments(videoId: string, viewerEmail: string): Promise<LessonComment[]> {
  await ensureSchema();
  const query = sql();
  const viewer = viewerEmail.trim().toLowerCase();
  const rows = await query`
    SELECT
      c.id,
      c.parent_id,
      c.depth,
      c.email,
      c.author_name,
      c.author_image,
      c.author_is_admin,
      c.body,
      c.edited_at,
      c.deleted_at,
      c.created_at,
      (SELECT count(*) FROM comment_likes l WHERE l.comment_id = c.id) AS like_count,
      EXISTS (
        SELECT 1 FROM comment_likes l WHERE l.comment_id = c.id AND l.email = ${viewer}
      ) AS liked_by_me
    FROM lesson_comments c
    WHERE c.video_id = ${videoId}
    ORDER BY c.created_at ASC
    LIMIT ${MAX_COMMENTS_PER_LESSON}
  `;
  return rows
    .map((row) => asComment(row as Record<string, unknown>, viewer))
    .filter((row): row is LessonComment => Boolean(row));
}

async function getParent(parentId: string, videoId: string) {
  const query = sql();
  const rows = await query`
    SELECT id, parent_id, depth FROM lesson_comments
    WHERE id = ${parentId} AND video_id = ${videoId} AND deleted_at IS NULL
    LIMIT 1
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row || typeof row.id !== "string") return null;
  return {
    id: row.id,
    parentId: typeof row.parent_id === "string" ? row.parent_id : null,
    depth: Number(row.depth) || 0,
  };
}

export async function createComment(input: {
  videoId: string;
  courseId: CourseId;
  parentId?: string | null;
  email: string;
  authorName: string;
  authorImage?: string | null;
  authorIsAdmin: boolean;
  body: string;
}) {
  const body = normalizeBody(input.body);
  if (!body) throw new Error("Write something first.");
  await ensureSchema();
  const query = sql();

  let parentId: string | null = null;
  let depth = 0;
  if (input.parentId) {
    const parent = await getParent(input.parentId, input.videoId);
    if (!parent) throw new Error("That comment is gone.");
    if (parent.depth >= MAX_COMMENT_DEPTH) {
      // Keep threads readable: deeper replies join the same level as their target.
      parentId = parent.parentId ?? parent.id;
      depth = MAX_COMMENT_DEPTH;
    } else {
      parentId = parent.id;
      depth = parent.depth + 1;
    }
  }

  const id = crypto.randomUUID();
  await query`
    INSERT INTO lesson_comments (
      id, video_id, course_id, parent_id, depth, email,
      author_name, author_image, author_is_admin, body
    )
    VALUES (
      ${id},
      ${input.videoId},
      ${input.courseId},
      ${parentId},
      ${depth},
      ${input.email.trim().toLowerCase()},
      ${input.authorName.slice(0, 80)},
      ${input.authorImage ?? null},
      ${input.authorIsAdmin},
      ${body}
    )
  `;
  return id;
}

export async function updateComment(input: { id: string; email: string; body: string; isAdmin: boolean }) {
  const body = normalizeBody(input.body);
  if (!body) throw new Error("Write something first.");
  await ensureSchema();
  const query = sql();
  const email = input.email.trim().toLowerCase();
  const rows = input.isAdmin
    ? await query`
        UPDATE lesson_comments
        SET body = ${body}, edited_at = now()
        WHERE id = ${input.id} AND deleted_at IS NULL
        RETURNING id
      `
    : await query`
        UPDATE lesson_comments
        SET body = ${body}, edited_at = now()
        WHERE id = ${input.id} AND email = ${email} AND deleted_at IS NULL
        RETURNING id
      `;
  if (rows.length === 0) throw new Error("That comment is gone.");
}

export async function deleteComment(input: { id: string; email: string; isAdmin: boolean }) {
  await ensureSchema();
  const query = sql();
  const email = input.email.trim().toLowerCase();
  // Soft delete so replies underneath keep their thread.
  const rows = input.isAdmin
    ? await query`
        UPDATE lesson_comments
        SET deleted_at = now(), body = '', author_name = '', author_image = NULL
        WHERE id = ${input.id} AND deleted_at IS NULL
        RETURNING id
      `
    : await query`
        UPDATE lesson_comments
        SET deleted_at = now(), body = '', author_name = '', author_image = NULL
        WHERE id = ${input.id} AND email = ${email} AND deleted_at IS NULL
        RETURNING id
      `;
  if (rows.length === 0) throw new Error("That comment is gone.");
}

export async function toggleLike(commentId: string, email: string) {
  await ensureSchema();
  const query = sql();
  const viewer = email.trim().toLowerCase();
  const exists = await query`
    SELECT 1 FROM lesson_comments WHERE id = ${commentId} AND deleted_at IS NULL LIMIT 1
  `;
  if (exists.length === 0) throw new Error("That comment is gone.");

  const removed = await query`
    DELETE FROM comment_likes WHERE comment_id = ${commentId} AND email = ${viewer} RETURNING comment_id
  `;
  if (removed.length === 0) {
    await query`
      INSERT INTO comment_likes (comment_id, email)
      VALUES (${commentId}, ${viewer})
      ON CONFLICT (comment_id, email) DO NOTHING
    `;
  }

  const counted = await query`
    SELECT count(*)::int AS like_count FROM comment_likes WHERE comment_id = ${commentId}
  `;
  const likeCount = Number((counted[0] as Record<string, unknown> | undefined)?.like_count) || 0;
  return { liked: removed.length === 0, likeCount };
}

export async function getCommentVideoId(commentId: string) {
  await ensureSchema();
  const query = sql();
  const rows = await query`SELECT video_id FROM lesson_comments WHERE id = ${commentId} LIMIT 1`;
  const row = rows[0] as Record<string, unknown> | undefined;
  return typeof row?.video_id === "string" ? row.video_id : null;
}
