"use client";

import { Sidebar } from "@/components/icons";
import { HlsPlayer } from "@/components/hls-player";
import { PLAYER_SIZES, THEATER_FIT, setLessonSidebarOpen, useLessonSidebar, usePlayerSize } from "@/components/player-size";

export function LessonStage({
  src,
  title,
  poster,
  videoId,
  startAt = 0,
}: {
  src: string;
  title: string;
  poster?: string;
  videoId?: string;
  startAt?: number;
}) {
  const [size, setSize] = usePlayerSize();
  const [sidebarOpen, setSidebarOpen] = useLessonSidebar();
  const theater = size === "theater";
  const frame = theater
    ? "-mx-4 sm:-mx-6 lg:-mx-8"
    : size === "snug"
      ? "mx-auto max-w-3xl"
      : "mx-auto max-w-5xl";
  const row = theater ? "" : size === "snug" ? "mx-auto max-w-3xl" : "mx-auto max-w-5xl";
  const lessonsOpen = sidebarOpen && !theater;

  function toggleLessons() {
    if (theater) {
      setSize("snug");
      setLessonSidebarOpen(true);
      return;
    }
    setSidebarOpen(!sidebarOpen);
  }

  return (
    <div>
      <div className={theater ? `${frame} bg-black` : frame}>
        <div className={theater ? THEATER_FIT : undefined}>
          <HlsPlayer src={src} title={title} poster={poster} videoId={videoId} startAt={startAt} flush={theater} />
        </div>
      </div>
      <div className={`mt-2 flex flex-wrap items-center justify-end gap-1 ${theater ? THEATER_FIT : row}`}>
        <button
          type="button"
          aria-pressed={lessonsOpen}
          onClick={toggleLessons}
          className={`me-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors duration-150 ${
            lessonsOpen
              ? "bg-primary/[0.07] text-primary"
              : "text-primary/45 hover:bg-primary/[0.04] hover:text-primary"
          }`}
        >
          <Sidebar className="size-3.5" />
          Lessons
        </button>
        <span className="text-[11px] text-primary/35">Player size</span>
        {PLAYER_SIZES.map((option) => {
          const active = option.id === size;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSize(option.id)}
              className={`inline-flex h-8 items-center rounded-full px-3 text-[12px] font-medium transition-colors duration-150 ${
                active
                  ? "bg-primary/[0.07] text-primary"
                  : "text-primary/45 hover:bg-primary/[0.04] hover:text-primary"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
