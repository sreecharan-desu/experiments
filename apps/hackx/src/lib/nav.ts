import { COURSE_LIST, type CourseId } from "@/lib/courses";

export const NAV_LINKS = [
  { href: "/#about", label: "About" },
  { href: "/#courses", label: "Courses" },
  { href: "/#method", label: "How you learn" },
  { href: "/#instructor", label: "Meet your Instructor" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function courseNavLinks(owned: Set<CourseId>) {
  return COURSE_LIST.map((course) => ({
    href: owned.has(course.id) ? `/learn/${course.id}` : `/courses/${course.id}`,
    label: course.shortName,
  }));
}

