import { NextResponse } from "next/server";
import { LessonRepository } from "@/server/repository/LessonRepository";
import { handleRouteError, HttpError, requireUid } from "@/server/auth";
import { ALL_LESSONS } from "@/lib/lessons/curriculum";

export async function GET(req: Request) {
  try {
    const uid = await requireUid(req);
    const progress = await LessonRepository.listForUser(uid);
    return NextResponse.json({ progress });
  } catch (err) {
    return handleRouteError(err, "lessons/progress");
  }
}

export async function POST(req: Request) {
  try {
    const uid = await requireUid(req);
    const body = await req.json().catch(() => ({}));

    const lessonId = String(body.lessonId ?? "");
    if (!ALL_LESSONS.some((l) => l.id === lessonId)) {
      throw new HttpError("Unknown lesson.", 400);
    }

    const mistakes = Number(body.mistakes ?? 0);

    const progress = await LessonRepository.markComplete({
      userId: uid,
      lessonId,
      completedAt: new Date().toISOString(),
      mistakes: Number.isFinite(mistakes) ? Math.max(0, Math.floor(mistakes)) : 0,
    });

    return NextResponse.json({ progress });
  } catch (err) {
    return handleRouteError(err, "lessons/complete");
  }
}
