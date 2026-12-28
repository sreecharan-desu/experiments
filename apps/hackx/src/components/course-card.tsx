"use client";

import { CourseCta } from "@/components/course-cta";
import { CourseLangBadges } from "@/components/course-lang-badges";
import { CourseThumb } from "@/components/course-thumb";
import { ownsCourse, useOwnedCourses } from "@/components/owned-courses";
import Link from "next/link";
import type { Course } from "@/lib/courses";
import { formatINR } from "@/lib/format";

export function CourseCard({
  course,
  featured = false,
}: {
  course: Course;
  featured?: boolean;
}) {
  const ownedSet = useOwnedCourses();
  const owned = ownsCourse(ownedSet, course.id);

  return (
    <article className="group/card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-primary/[0.06] bg-card transition-[border-color,box-shadow] duration-300 hover:border-primary/20 hover:shadow-primary/[0.03]">
      <div className="relative aspect-[16/10] overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover/card:scale-[1.02]">
          <CourseThumb courseId={course.id} priority={featured} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-6">
        <p className="text-sm font-medium text-secondary">{course.tracks.join(" · ")}</p>
        <CourseLangBadges languages={course.languages} />
        <h3 className="font-display mt-3 text-2xl tracking-tight text-primary">{course.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-secondary">{course.tagline}</p>
        {owned ? (
          <p className="mt-3 text-sm text-secondary">Yours · lifetime access</p>
        ) : course.couponPriceInr !== course.launchPriceInr ? (
          <p className="mt-3 text-sm text-secondary">
            <span className="font-display text-lg tracking-tight text-primary">{formatINR(course.couponPriceInr)}</span>
            <span className="ml-2 line-through">{formatINR(course.launchPriceInr)}</span>
          </p>
        ) : (
          <p className="mt-3 font-display text-lg tracking-tight text-primary">{formatINR(course.launchPriceInr)}</p>
        )}
        <ul className="mt-5 space-y-2 text-sm text-secondary">
          {course.includes.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-accent/80" />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-1 flex-col justify-end gap-3">
          <CourseCta courseId={course.id} shortName={course.shortName} featured={featured} />
          <Link
            href={`/courses/${course.id}#syllabus`}
            className="text-center text-sm font-medium text-secondary transition-colors duration-150 hover:text-primary"
          >
            Preview syllabus
          </Link>
        </div>
      </div>
    </article>
  );
}
