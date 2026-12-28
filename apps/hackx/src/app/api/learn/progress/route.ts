import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canWatchVideo } from "@/lib/entitlements";
import { logError } from "@/lib/log";
import { upsertProgress } from "@/lib/progress";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) return NextResponse.json({ error: "Sign in." }, { status: 401 });

  const body = (await request.json()) as {
    videoId?: string;
    positionSec?: number;
    completed?: boolean;
    durationSec?: number;
  };
  const video = await getVideo(body.videoId ?? "");
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await canWatchVideo(email, video))) {
    return NextResponse.json({ error: "No access." }, { status: 401 });
  }

  try {
    await upsertProgress({
      email,
      video,
      positionSec: Number(body.positionSec) || 0,
      completed: Boolean(body.completed),
      durationSec: typeof body.durationSec === "number" ? body.durationSec : video.durationSec,
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    logError("learn.progress", error);
    return NextResponse.json({ error: "Could not save progress." }, { status: 500 });
  }
}
