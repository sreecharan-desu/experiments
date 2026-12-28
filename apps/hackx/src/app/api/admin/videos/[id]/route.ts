import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logError } from "@/lib/log";
import { presignPut, readR2Config } from "@/lib/r2";
import { deleteVideo, enqueueTranscode, getVideo, reorderVideo, setVideoThumb, setVideoWeek, setWeekTitle, stillObjectKey, STILL_TYPES } from "@/lib/videos";
import { parseWeek } from "@/lib/weeks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const { id } = await context.params;
  const video = await getVideo(id);
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });

  try {
    const body = (await request.json()) as {
      direction?: "up" | "down";
      retry?: boolean;
      thumbKey?: string;
      stillContentType?: string;
      week?: number;
      weekTitle?: string;
    };
    if (body.stillContentType) {
      if (!readR2Config()) return NextResponse.json({ error: "R2 is not configured." }, { status: 503 });
      const contentType = body.stillContentType.trim();
      if (!STILL_TYPES.has(contentType)) {
        return NextResponse.json({ error: "That still type is not allowed." }, { status: 400 });
      }
      const stillKey = stillObjectKey(video.id);
      const stillPutUrl = await presignPut(stillKey, contentType);
      return NextResponse.json({ stillPutUrl, stillKey, contentType });
    }
    if (body.retry) {
      if (video.status !== "error" && video.status !== "uploading") {
        return NextResponse.json({ video });
      }
      await enqueueTranscode(video.id);
      return NextResponse.json({ video: await getVideo(video.id) });
    }
    if (body.thumbKey?.trim()) {
      await setVideoThumb(video.id, body.thumbKey.trim());
      return NextResponse.json({ video: await getVideo(video.id) });
    }
    if (typeof body.weekTitle === "string") {
      const week = parseWeek(body.week) ?? video.week;
      await setWeekTitle(video.courseId, week, body.weekTitle);
      return NextResponse.json({ video: await getVideo(video.id) });
    }
    if (body.week != null) {
      const week = parseWeek(body.week);
      if (!week) return NextResponse.json({ error: "Week must be between 1 and 52." }, { status: 400 });
      const next = await setVideoWeek(video.id, week);
      return NextResponse.json({ video: next });
    }
    if (body.direction === "up" || body.direction === "down") {
      const next = await reorderVideo(video.id, body.direction);
      return NextResponse.json({ video: next });
    }
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  } catch (error) {
    logError("admin.videos.patch", error);
    return NextResponse.json({ error: "Could not update recording." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const { id } = await context.params;
  try {
    const ok = await deleteVideo(id);
    if (!ok) return NextResponse.json({ error: "Not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("admin.videos.delete", error);
    return NextResponse.json({ error: "Could not delete recording." }, { status: 500 });
  }
}
