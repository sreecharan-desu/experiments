import { ALL_LESSONS } from "@/lib/lessons/curriculum";
import LessonClient from "./LessonClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_LESSONS.map((l) => ({ lessonId: l.id }));
}

export default function LessonPage() {
  return <LessonClient />;
}
