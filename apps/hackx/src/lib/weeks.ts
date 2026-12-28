import type { CourseId } from "@/lib/courses";

export function parseWeek(value: unknown) {
  const n = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(n) || n < 1 || n > 52) return null;
  return n;
}

export function weekLabel(week: number, title?: string | null) {
  const name = title?.trim();
  return name ? `Week ${week} · ${name}` : `Week ${week}`;
}

export function lessonCode(week: number, indexInWeek: number) {
  return `${week}.${indexInWeek + 1}`;
}

export function groupByWeek<T extends { week: number; weekTitle?: string | null }>(items: T[]) {
  const map = new Map<number, T[]>();
  for (const item of items) {
    const week = item.week >= 1 ? item.week : 1;
    const list = map.get(week) ?? [];
    list.push(item);
    map.set(week, list);
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([week, lessons]) => ({
      week,
      title: lessons.find((item) => item.weekTitle?.trim())?.weekTitle ?? "",
      lessons,
    }));
}

export function groupByCourseWeek<T extends { courseId: CourseId; week: number; weekTitle?: string | null }>(
  items: T[],
) {
  const courses = new Map<CourseId, T[]>();
  for (const item of items) {
    const list = courses.get(item.courseId) ?? [];
    list.push(item);
    courses.set(item.courseId, list);
  }
  return [...courses.entries()].map(([courseId, videos]) => ({
    courseId,
    weeks: groupByWeek(videos),
  }));
}
