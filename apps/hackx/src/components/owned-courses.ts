"use client";

import { useEffect, useState } from "react";
import { loadMe, subscribeMe } from "@/components/me";
import { COURSE_LIST, type CourseId } from "@/lib/courses";

export function useOwnedCourses() {
  const [owned, setOwned] = useState<Set<CourseId> | null>(null);

  useEffect(() => {
    let cancelled = false;

    function pull(force = false) {
      loadMe(force)
        .then((data) => {
          if (!cancelled) setOwned(new Set(data.courses ?? []));
        })
        .catch(() => {
          if (!cancelled) setOwned(new Set());
        });
    }

    pull();
    const unsubscribe = subscribeMe(() => pull());
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return owned;
}

export function ownsCourse(owned: Set<CourseId> | null, courseId: CourseId) {
  return Boolean(owned?.has(courseId));
}

export function ownsAllCourses(owned: Set<CourseId> | null) {
  if (!owned) return false;
  return COURSE_LIST.every((course) => owned.has(course.id));
}
