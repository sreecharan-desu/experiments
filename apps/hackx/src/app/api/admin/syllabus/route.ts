import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { isTrackId } from "@/lib/courses";
import { logError } from "@/lib/log";
import { saveSyllabus, type SyllabusTrack } from "@/lib/syllabus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;

  try {
    const body = (await request.json()) as Partial<SyllabusTrack>;
    if (!isTrackId(body.track)) {
      return NextResponse.json({ error: "Unknown track." }, { status: 400 });
    }
    const track = await saveSyllabus({
      track: body.track,
      title: typeof body.title === "string" ? body.title : "",
      note: typeof body.note === "string" ? body.note : "",
      topics: Array.isArray(body.topics) ? body.topics : [],
      projects: Array.isArray(body.projects) ? body.projects : [],
      resources: Array.isArray(body.resources) ? body.resources : [],
    });
    return NextResponse.json({ ok: true, track });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save syllabus.";
    if (message === "Unknown track." || message === "Add at least one topic.") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    logError("admin.syllabus.save", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
