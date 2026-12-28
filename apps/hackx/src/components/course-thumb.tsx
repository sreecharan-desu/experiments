"use client";

import { COURSES, type CourseId } from "@/lib/courses";
import { ownsCourse, useOwnedCourses } from "@/components/owned-courses";

export function CourseThumb({
  courseId,
  className = "",
  priority = false,
}: {
  courseId: CourseId;
  className?: string;
  priority?: boolean;
}) {
  const course = COURSES[courseId];
  const owned = ownsCourse(useOwnedCourses(), courseId);

  return (
    <>
      {/* Static files in /public — skip the optimizer so covers never 404 as /_next/image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={course.thumbnail}
        alt={`${course.name} cover`}
        width={1280}
        height={800}
        fetchPriority={priority ? "high" : "auto"}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`absolute inset-0 size-full object-cover object-top ${className}`}
      />
      {owned ? (
        <span className="absolute left-3 top-3 z-10 inline-flex h-7 items-center rounded-full bg-white/92 px-2.5 text-[11px] font-medium tracking-wide text-[hsl(225_50%_13%)] shadow-[0_1px_2px_rgba(0,0,0,0.12)]">
          Purchased
        </span>
      ) : null}
    </>
  );
}
