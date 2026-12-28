import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canWatchVideo } from "@/lib/entitlements";
import { rewriteMasterPlaylist } from "@/lib/hls-playlist";
import { logError } from "@/lib/log";
import { readObjectText, readR2Config } from "@/lib/r2";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const video = await getVideo(id);
  if (!video || video.status !== "ready" || !video.hlsPrefix) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (!(await canWatchVideo(email, video))) {
    return NextResponse.json({ error: "Sign in and enroll to watch." }, { status: 401 });
  }
  if (!readR2Config()) {
    return NextResponse.json({ error: "Media is not configured." }, { status: 503 });
  }

  try {
    const master = await readObjectText(`${video.hlsPrefix}master.m3u8`);
    const body = rewriteMasterPlaylist(master, (file) => `/api/learn/variant?id=${encodeURIComponent(video.id)}&file=${encodeURIComponent(file)}`);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl",
        "Cache-Control": "private, max-age=20",
      },
    });
  } catch (error) {
    logError("learn.master", error);
    return NextResponse.json({ error: "Playlist unavailable." }, { status: 502 });
  }
}
