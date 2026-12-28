import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canWatchVideo } from "@/lib/entitlements";
import { logError } from "@/lib/log";
import { readObjectBytes, readR2Config } from "@/lib/r2";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const video = await getVideo(id);
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await canWatchVideo(email, video))) {
    return NextResponse.json({ error: "Sign in to view." }, { status: 401 });
  }
  if (!readR2Config()) return NextResponse.json({ error: "Media is not configured." }, { status: 503 });

  const key = video.thumbKey || (video.hlsPrefix ? `${video.hlsPrefix}poster.jpg` : "");
  if (!key) return NextResponse.json({ error: "No poster." }, { status: 404 });

  try {
    const object = await readObjectBytes(key);
    if (!object) return NextResponse.json({ error: "No poster." }, { status: 404 });
    return new NextResponse(Buffer.from(object.bytes), {
      headers: {
        "Content-Type": object.contentType.includes("image") ? object.contentType : "image/jpeg",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    logError("learn.poster", error);
    return NextResponse.json({ error: "Poster unavailable." }, { status: 502 });
  }
}
