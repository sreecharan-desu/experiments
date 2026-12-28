"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { trackLabel, type CourseId, type TrackId } from "@/lib/courses";
import { formatDuration } from "@/lib/format";
import type { SyllabusTrack } from "@/lib/syllabus";
import type { VideoStatus } from "@/lib/videos";
import { groupByWeek, lessonCode, weekLabel } from "@/lib/weeks";
import { ChevronDown, ChevronLeft, Sidebar } from "@/components/icons";
import { setLessonSidebarOpen, useLessonSidebar, usePlayerSize } from "@/components/player-size";
import { WhatsAppCta } from "@/components/whatsapp-cta";

export type LearnLessonRow = {
  id: string;
  slug: string;
  title: string;
  durationSec: number | null;
  status: VideoStatus;
  completed: boolean;
  week: number;
  weekTitle: string | null;
};

export function LearnWorkspace({
  courseId,
  courseName,
  lessons,
  currentId,
  whatsapp,
  syllabi = [],
  tracks = [],
  children,
}: {
  courseId: CourseId;
  courseName: string;
  lessons: LearnLessonRow[];
  currentId?: string;
  whatsapp?: string | null;
  syllabi?: SyllabusTrack[];
  tracks?: TrackId[];
  children: ReactNode;
}) {
  const weeks = groupByWeek(lessons);
  const currentWeek = lessons.find((lesson) => lesson.id === currentId)?.week;
  // The week holding the current lesson opens by default; anything the student
  // toggles wins over that.
  const [toggled, setToggled] = useState<Record<number, boolean>>({});
  const [size] = usePlayerSize();
  const [sidebarOpen, setSidebarOpen] = useLessonSidebar();
  const theater = Boolean(currentId) && size === "theater";
  const showSidebar = !currentId || (!theater && sidebarOpen);

  return (
    <div
      className={`lg:grid lg:min-h-[calc(100dvh-4rem)] ${
        showSidebar ? "lg:grid-cols-[16.5rem_minmax(0,1fr)]" : "lg:grid-cols-1"
      }`}
    >
      <aside
        className={`${showSidebar ? "" : "hidden"} order-2 border-t border-primary/[0.06] bg-card/40 lg:order-1 lg:border-r lg:border-t-0 lg:bg-transparent`}
      >
        <div className="px-3 py-4 lg:sticky lg:top-[calc(4rem+env(safe-area-inset-top))] lg:max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] lg:overflow-y-auto lg:px-4 lg:py-5">
          <div className="flex items-center gap-2">
            <Link
              href="/learn"
              className="inline-flex items-center gap-1 text-[12px] tracking-wide text-primary/40 transition-colors duration-150 hover:text-primary"
            >
              <ChevronLeft className="size-3" />
              Library
            </Link>
            {currentId ? (
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="ms-auto inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium text-primary/40 transition-colors duration-150 hover:bg-primary/[0.04] hover:text-primary"
                aria-label="Hide lessons"
                title="Hide lessons"
              >
                <Sidebar className="size-3.5" />
                Hide
              </button>
            ) : null}
          </div>
          <h1 className="mt-3 truncate text-[15px] font-medium tracking-tight text-primary">{courseName}</h1>

          {lessons.length === 0 ? (
            <div className="mt-6">
              <p className="text-[13px] leading-relaxed text-secondary">Recordings will be uploaded soon.</p>
              {tracks.length > 0 ? (
                <div className="mt-5 space-y-5 border-t border-primary/[0.06] pt-5">
                  {tracks.map((track) => {
                    const syllabus = syllabi.find((item) => item.track === track);
                    if (!syllabus) return null;
                    return (
                      <div key={track}>
                        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-primary/35">
                          {trackLabel(track)}
                        </p>
                        <ul className="mt-2.5 space-y-3">
                          {syllabus.topics.map((group) => (
                            <li key={`${track}-${group.heading}-${group.items[0] ?? ""}`}>
                              {group.heading ? (
                                <p className="text-[12px] font-medium text-primary">{group.heading}</p>
                              ) : null}
                              <ol
                                className={`space-y-1 text-[12px] leading-relaxed text-secondary ${group.heading ? "mt-1.5" : ""}`}
                              >
                                {group.items.map((item) => (
                                  <li key={item} className="truncate">
                                    {item}
                                  </li>
                                ))}
                              </ol>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : (
            <nav className="mt-5 space-y-0.5" aria-label="Lessons">
              {weeks.map((group) => {
                const open = toggled[group.week] ?? group.week === currentWeek;
                const weekDone = group.lessons.filter((lesson) => lesson.completed).length;
                return (
                  <details
                    key={group.week}
                    open={open}
                    className="group/week"
                    onToggle={(event) => {
                      const nextOpen = event.currentTarget.open;
                      setToggled((current) =>
                        current[group.week] === nextOpen ? current : { ...current, [group.week]: nextOpen },
                      );
                    }}
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-2 py-2 text-[13px] font-medium text-primary marker:content-none hover:bg-primary/[0.03] [&::-webkit-details-marker]:hidden">
                      <ChevronDown className="size-3 shrink-0 -rotate-90 text-primary/35 transition-transform duration-150 group-open/week:rotate-0" />
                      <span className="min-w-0 flex-1 truncate">{weekLabel(group.week, group.title)}</span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-primary/30">
                        {weekDone}/{group.lessons.length}
                      </span>
                    </summary>
                    <ol className="mb-1.5 ml-2 space-y-px border-l border-primary/[0.06] pl-2">
                      {group.lessons.map((lesson, index) => {
                        const current = lesson.id === currentId;
                        const ready = lesson.status === "ready";
                        const code = lessonCode(group.week, index);
                        const duration = formatDuration(lesson.durationSec);
                        const body = (
                          <>
                            <span
                              className={`mt-1.5 size-1.5 shrink-0 rounded-full ${
                                lesson.completed
                                  ? "bg-accent"
                                  : current
                                    ? "bg-primary"
                                    : "bg-primary/20"
                              }`}
                              aria-hidden
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-baseline gap-1.5">
                                <span className="shrink-0 font-mono text-[10px] tabular-nums text-primary/30">
                                  {code}
                                </span>
                                <span className="truncate">{lesson.title}</span>
                              </span>
                              {duration || (!ready && lesson.status) ? (
                                <span className="mt-0.5 block text-[10px] text-primary/30">
                                  {[duration, ready ? null : lesson.status].filter(Boolean).join(" · ")}
                                </span>
                              ) : null}
                            </span>
                          </>
                        );
                        return (
                          <li key={lesson.id}>
                            {ready ? (
                              <Link
                                href={`/learn/${courseId}/${lesson.slug}`}
                                aria-current={current ? "page" : undefined}
                                className={`flex items-start gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors duration-150 ${
                                  current
                                    ? "bg-primary/[0.05] font-medium text-primary"
                                    : "text-secondary hover:bg-primary/[0.03] hover:text-primary"
                                }`}
                              >
                                {body}
                              </Link>
                            ) : (
                              <div className="flex items-start gap-2 rounded-md px-2 py-1.5 text-[13px] text-primary/35">
                                {body}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </details>
                );
              })}
            </nav>
          )}

          {whatsapp ? (
            <div className="mt-6 border-t border-primary/[0.06] pt-4">
              <WhatsAppCta href={whatsapp} compact />
            </div>
          ) : null}
        </div>
      </aside>
      <section
        className={`order-1 min-w-0 lg:order-2 ${
          theater
            ? "px-4 pt-3 pb-8 sm:px-6 lg:px-8 [&_h2]:text-[15px] [&_h2]:leading-snug"
            : "px-4 py-5 sm:px-6 sm:py-6 lg:px-8"
        }`}
      >
        {children}
      </section>
    </div>
  );
}
