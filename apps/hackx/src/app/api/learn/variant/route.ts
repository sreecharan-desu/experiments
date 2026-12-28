import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canWatchVideo } from "@/lib/entitlements";
import { isSafeHlsFile, rewriteMediaPlaylist } from "@/lib/hls-playlist";
import { logError } from "@/lib/log";
import { presignGet, readObjectText, readR2Config } from "@/lib/r2";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const file = url.searchParams.get("file") ?? "";
  if (!isSafeHlsFile(file)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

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
    const playlist = await readObjectText(`${video.hlsPrefix}${file}`);
    const body = await rewriteMediaPlaylist(playlist, (segment) =>
      presignGet(`${video.hlsPrefix}${segment}`, 15 * 60),
    );
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl",
        "Cache-Control": "private, max-age=20",
      },
    });
  } catch (error) {
    logError("learn.variant", error);
    return NextResponse.json({ error: "Playlist unavailable." }, { status: 502 });
  }
}
