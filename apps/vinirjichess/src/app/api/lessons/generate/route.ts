import { NextResponse } from "next/server";
import { findLesson } from "@/lib/lessons/curriculum";
import { generateLessonAsync } from "@/lib/lessons/generateLesson";

export async function GET(req: Request) {
  const lessonId = new URL(req.url).searchParams.get("id") ?? "";
  const found = findLesson(lessonId);
  if (!found) {
    return NextResponse.json({ error: "Unknown lesson." }, { status: 404 });
  }

  const lesson = await generateLessonAsync(found.lesson);
  return NextResponse.json({ lesson, moduleTitle: found.module.title });
}
