import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { createComment, listComments } from "@/lib/comments";
import { canWatchVideo } from "@/lib/entitlements";
import { logError } from "@/lib/log";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) return NextResponse.json({ error: "Sign in." }, { status: 401 });

  const videoId = new URL(request.url).searchParams.get("videoId") ?? "";
  const video = await getVideo(videoId);
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await canWatchVideo(email, video))) {
    return NextResponse.json({ error: "No access." }, { status: 401 });
  }

  try {
    return NextResponse.json({ comments: await listComments(video.id, email) }, { headers: noStore });
  } catch (error) {
    logError("comments.list", error);
    return NextResponse.json({ error: "Could not load comments." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  if (!rateLimit(clientKey(request, "comment"), 12, 60_000)) {
    return NextResponse.json({ error: "Slow down a moment." }, { status: 429 });
  }

  const body = (await request.json()) as { videoId?: string; parentId?: string | null; body?: string };
  const video = await getVideo(body.videoId ?? "");
  if (!video) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await canWatchVideo(email, video))) {
    return NextResponse.json({ error: "No access." }, { status: 401 });
  }

  try {
    const admin = await isAdmin(email);
    await createComment({
      videoId: video.id,
      courseId: video.courseId,
      parentId: body.parentId ?? null,
      email,
      authorName: session?.user?.name?.trim() || email.split("@")[0],
      authorImage: session?.user?.image ?? null,
      authorIsAdmin: admin,
      body: body.body ?? "",
    });
    return NextResponse.json({ comments: await listComments(video.id, email) }, { headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not post that.";
    if (message === "Write something first." || message === "That comment is gone.") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("comments.create", error);
    return NextResponse.json({ error: "Could not post that." }, { status: 500 });
  }
}
