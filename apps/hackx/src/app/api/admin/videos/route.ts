import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { isCourseId } from "@/lib/courses";
import { logError } from "@/lib/log";
import { presignPut, readR2Config } from "@/lib/r2";
import { createVideo, listVideos, slugifyLesson, stillObjectKey, STILL_TYPES } from "@/lib/videos";
import { parseWeek } from "@/lib/weeks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const videos = await listVideos();
    return NextResponse.json({ videos });
  } catch (error) {
    logError("admin.videos.list", error);
    return NextResponse.json({ error: "Could not list recordings." }, { status: 500 });
  }
}

const ALLOWED_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-matroska",
  "application/octet-stream",
]);

function safeFilename(name: string) {
  const base = name.split(/[/\\]/).pop()?.trim() || "source.mp4";
  const cleaned = base.replace(/[^\w.-]+/g, "-").replace(/^\.+/, "").slice(0, 120);
  return cleaned || "source.mp4";
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  if (!readR2Config()) {
    return NextResponse.json({ error: "R2 is not configured." }, { status: 503 });
  }

  try {
    const body = (await request.json()) as {
      courseId?: string;
      title?: string;
      slug?: string;
      isFree?: boolean;
      contentType?: string;
      filename?: string;
      stillContentType?: string;
      week?: number;
    };

    if (!isCourseId(body.courseId)) {
      return NextResponse.json({ error: "Unknown course." }, { status: 400 });
    }

    const title = body.title?.trim() ?? "";
    const slug = slugifyLesson(body.slug || title);
    if (!title || !slug) {
      return NextResponse.json({ error: "Title and slug are required." }, { status: 400 });
    }

    const contentType = body.contentType?.trim() || "application/octet-stream";
    if (!ALLOWED_TYPES.has(contentType)) {
      return NextResponse.json({ error: "That file type is not allowed." }, { status: 400 });
    }

    const filename = safeFilename(body.filename || "source.mp4");
    const id = crypto.randomUUID();
    const sourceKey = `masters/${id}/${filename}`;
    const stillType = body.stillContentType?.trim();
    const stillKey = stillObjectKey(id);

    const video = await createVideo({
      id,
      courseId: body.courseId,
      title,
      slug,
      isFree: Boolean(body.isFree),
      sourceKey,
      week: parseWeek(body.week) ?? 1,
    });
    const putUrl = await presignPut(sourceKey, contentType);
    const hasStill = Boolean(stillType && STILL_TYPES.has(stillType));
    const stillPutUrl = hasStill ? await presignPut(stillKey, stillType as string) : undefined;

    return NextResponse.json({
      video,
      putUrl,
      contentType,
      stillPutUrl,
      stillKey: hasStill ? stillKey : undefined,
      stillContentType: hasStill ? stillType : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("duplicate key") || message.includes("unique")) {
      return NextResponse.json({ error: "That lesson slug already exists for this course." }, { status: 409 });
    }
    logError("admin.videos.create", error);
    return NextResponse.json({ error: "Could not start upload." }, { status: 500 });
  }
}
