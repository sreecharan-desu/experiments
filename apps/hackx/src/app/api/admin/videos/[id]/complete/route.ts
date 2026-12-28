import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logError } from "@/lib/log";
import { enqueueTranscode, getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;

  const { id } = await context.params;
  const video = await getVideo(id);
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (video.status !== "uploading" && video.status !== "error") {
    return NextResponse.json({ video });
  }

  try {
    await enqueueTranscode(video.id);
    const next = await getVideo(video.id);
    return NextResponse.json({ video: next });
  } catch (error) {
    logError("admin.videos.enqueue", error);
    return NextResponse.json({ error: "Could not queue transcode." }, { status: 500 });
  }
}
