import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logError } from "@/lib/log";
import { readObjectBytes, readR2Config } from "@/lib/r2";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const { id } = await context.params;
  const video = await getVideo(id);
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!readR2Config()) return NextResponse.json({ error: "Media is not configured." }, { status: 503 });

  const key = video.thumbKey || (video.hlsPrefix ? `${video.hlsPrefix}poster.jpg` : "");
  if (!key) return new NextResponse(null, { status: 204 });

  try {
    const object = await readObjectBytes(key);
    if (!object) return new NextResponse(null, { status: 204 });
    return new NextResponse(Buffer.from(object.bytes), {
      headers: {
        "Content-Type": object.contentType.includes("image") ? object.contentType : "image/jpeg",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logError("admin.videos.poster", error);
    return new NextResponse(null, { status: 204 });
  }
}
