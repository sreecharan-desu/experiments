"use client";

import { ownsCourse, useOwnedCourses } from "@/components/owned-courses";
import type { CourseId } from "@/lib/courses";
import { LiquidButton } from "@/components/ui/liquid-glass-button";

export function CourseCta({
  courseId,
  shortName,
  featured = false,
}: {
  courseId: CourseId;
  shortName: string;
  featured?: boolean;
}) {
  const ownedSet = useOwnedCourses();
  const owned = ownsCourse(ownedSet, courseId);

  if (owned) {
    return (
      <LiquidButton
        href={`/learn/${courseId}`}
        variant="primary"
        size="lg"
        className="w-full"
      >
        Open course
      </LiquidButton>
    );
  }

  return (
    <LiquidButton
      href={`/checkout?course=${courseId}`}
      variant={featured ? "primary" : "outline"}
      size="lg"
      className="w-full"
    >
      Enroll in {shortName}
    </LiquidButton>
  );
}
