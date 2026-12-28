import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { deleteComment, getCommentVideoId, listComments, updateComment } from "@/lib/comments";
import { canWatchVideo } from "@/lib/entitlements";
import { logError } from "@/lib/log";
import { getVideo } from "@/lib/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

async function guard(commentId: string) {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) {
    return { ok: false as const, response: NextResponse.json({ error: "Sign in." }, { status: 401 }) };
  }
  const videoId = await getCommentVideoId(commentId);
  const video = videoId ? await getVideo(videoId) : null;
  if (!video) {
    return { ok: false as const, response: NextResponse.json({ error: "Not found." }, { status: 404 }) };
  }
  if (!(await canWatchVideo(email, video))) {
    return { ok: false as const, response: NextResponse.json({ error: "No access." }, { status: 401 }) };
  }
  return { ok: true as const, email, video, admin: await isAdmin(email) };
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const gate = await guard(id);
  if (!gate.ok) return gate.response;

  const body = (await request.json()) as { body?: string };
  try {
    await updateComment({ id, email: gate.email, body: body.body ?? "", isAdmin: gate.admin });
    return NextResponse.json({ comments: await listComments(gate.video.id, gate.email) }, { headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save that.";
    if (message === "Write something first." || message === "That comment is gone.") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("comments.update", error);
    return NextResponse.json({ error: "Could not save that." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const gate = await guard(id);
  if (!gate.ok) return gate.response;

  try {
    await deleteComment({ id, email: gate.email, isAdmin: gate.admin });
    return NextResponse.json({ comments: await listComments(gate.video.id, gate.email) }, { headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete that.";
    if (message === "That comment is gone.") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("comments.delete", error);
    return NextResponse.json({ error: "Could not delete that." }, { status: 500 });
  }
}
