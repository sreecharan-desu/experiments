"use client";

import { CourseCta } from "@/components/course-cta";
import { ownsCourse, useOwnedCourses } from "@/components/owned-courses";
import { Price } from "@/components/price";
import type { CourseId } from "@/lib/courses";

export function CourseBuy({
  courseId,
  shortName,
  launch,
  amount,
  percent,
}: {
  courseId: CourseId;
  shortName: string;
  launch: number;
  amount: number;
  percent?: number;
}) {
  const ownedSet = useOwnedCourses();
  const owned = ownsCourse(ownedSet, courseId);

  return (
    <div className="min-w-[12rem] flex-1">
      {owned ? (
        <p className="mt-5 text-sm text-secondary">Yours · lifetime access</p>
      ) : (
        <div className="mt-5">
          <Price launch={launch} amount={amount} percent={percent} />
        </div>
      )}
      <div className="mt-8">
        <CourseCta courseId={courseId} shortName={shortName} featured />
      </div>
    </div>
  );
}
