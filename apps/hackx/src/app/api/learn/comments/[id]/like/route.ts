import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getCommentVideoId, toggleLike } from "@/lib/comments";
import { canWatchVideo } from "@/lib/entitlements";
import { logError } from "@/lib/log";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  if (!rateLimit(clientKey(request, "comment-like"), 60, 60_000)) {
    return NextResponse.json({ error: "Slow down a moment." }, { status: 429 });
  }

  const videoId = await getCommentVideoId(id);
  const video = videoId ? await getVideo(videoId) : null;
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await canWatchVideo(email, video))) {
    return NextResponse.json({ error: "No access." }, { status: 401 });
  }

  try {
    const result = await toggleLike(id, email);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save that.";
    if (message === "That comment is gone.") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("comments.like", error);
    return NextResponse.json({ error: "Could not save that." }, { status: 500 });
  }
}
