"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { ChevronDown, ChevronUp } from "@/components/icons";
import { COURSE_LIST, COURSES, type CourseId } from "@/lib/courses";
import { formatDuration } from "@/lib/format";
import { posterSrc, type Video, type VideoStatus } from "@/lib/videos";
import { groupByCourseWeek, lessonCode, weekLabel } from "@/lib/weeks";
import { adminFilterChip, adminGhostBtn, adminIconBtn, adminList, adminSearch, adminStatusChip } from "../fields";
import { AdminNotice } from "../notice";

const STATUSES: Array<VideoStatus | "all"> = ["all", "ready", "processing", "queued", "uploading", "error"];

export function VideosTable({
  videos,
  onChange,
}: {
  videos: Video[];
  onChange: Dispatch<SetStateAction<Video[]>>;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [course, setCourse] = useState<CourseId | "all">("all");
  const [status, setStatus] = useState<VideoStatus | "all">("all");
  const [stills, setStills] = useState<Record<string, number>>({});
  const stillPickers = useRef(new Map<string, HTMLInputElement>());

  const bounds = useMemo(() => {
    const first = new Set<string>();
    const last = new Set<string>();
    const seen = new Map<string, string[]>();
    for (const video of videos) {
      const key = `${video.courseId}:${video.week}`;
      const ids = seen.get(key) ?? [];
      ids.push(video.id);
      seen.set(key, ids);
    }
    for (const ids of seen.values()) {
      if (ids[0]) first.add(ids[0]);
      if (ids[ids.length - 1]) last.add(ids[ids.length - 1]);
    }
    return { first, last };
  }, [videos]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return videos.filter((video) => {
      if (course !== "all" && video.courseId !== course) return false;
      if (status !== "all" && video.status !== status) return false;
      if (!needle) return true;
      return (
        video.title.toLowerCase().includes(needle) ||
        video.slug.toLowerCase().includes(needle) ||
        COURSES[video.courseId].name.toLowerCase().includes(needle)
      );
    });
  }, [videos, course, status, query]);

  const groups = useMemo(() => groupByCourseWeek(filtered), [filtered]);

  const canReorder = status === "all" && !query.trim();

  async function act(id: string, body: Record<string, unknown> | "DELETE") {
    setError("");
    setBusy(id);
    try {
      const response = await fetch(`/api/admin/videos/${id}`, {
        method: body === "DELETE" ? "DELETE" : "PATCH",
        headers: body === "DELETE" ? undefined : { "Content-Type": "application/json" },
        body: body === "DELETE" ? undefined : JSON.stringify(body),
      });
      const data = (await response.json()) as { error?: string; video?: Video };
      if (!response.ok) throw new Error(data.error || "Request failed.");
      if (body === "DELETE") {
        onChange((current) => current.filter((video) => video.id !== id));
      } else if (data.video) {
        onChange((current) =>
          sortVideos(
            current.map((video) => {
              if (video.id === id) return data.video!;
              if (
                typeof body === "object" &&
                "weekTitle" in body &&
                video.courseId === data.video!.courseId &&
                video.week === data.video!.week
              ) {
                return { ...video, weekTitle: data.video!.weekTitle };
              }
              return video;
            }),
          ),
        );
      }
      setBusy("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
      setBusy("");
    }
  }

  async function move(id: string, direction: "up" | "down") {
    const previous = videos;
    setError("");
    setBusy(id);
    onChange((current) => swapInCourse(current, id, direction));
    try {
      const response = await fetch(`/api/admin/videos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direction }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not reorder.");
      setBusy("");
    } catch (err) {
      onChange(previous);
      setError(err instanceof Error ? err.message : "Could not reorder.");
      setBusy("");
    }
  }

  async function replaceStill(video: Video, file: File) {
    setError("");
    setBusy(video.id);
    try {
      const signed = await fetch(`/api/admin/videos/${video.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stillContentType: file.type || "image/jpeg" }),
      });
      const data = (await signed.json()) as {
        error?: string;
        stillPutUrl?: string;
        stillKey?: string;
        contentType?: string;
      };
      if (!signed.ok || !data.stillPutUrl || !data.stillKey) {
        throw new Error(data.error || "Could not start still upload.");
      }
      await putFile(data.stillPutUrl, file, data.contentType || file.type || "image/jpeg");
      const saved = await fetch(`/api/admin/videos/${video.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thumbKey: data.stillKey }),
      });
      const result = (await saved.json()) as { error?: string; video?: Video };
      if (!saved.ok) throw new Error(result.error || "Could not save still.");
      if (result.video) {
        onChange((current) => current.map((item) => (item.id === video.id ? result.video! : item)));
      }
      setStills((current) => ({ ...current, [video.id]: Date.now() }));
      setBusy("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Still upload failed.");
      setBusy("");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={adminFilterChip(course === "all")} onClick={() => setCourse("all")}>
            All courses
          </button>
          {COURSE_LIST.map((item) => (
            <button
              key={item.id}
              type="button"
              className={adminFilterChip(course === item.id)}
              onClick={() => setCourse(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUSES.map((item) => (
            <button
              key={item}
              type="button"
              className={adminFilterChip(status === item)}
              onClick={() => setStatus(item)}
            >
              {item === "all" ? "All status" : item}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by title or slug"
          className={adminSearch}
        />
      </div>
      <p className="mt-4 text-sm text-secondary">
        {filtered.length} of {videos.length} recordings. Assign a week, then use arrows inside that week.
      </p>
      <div className="mt-3">
        <AdminNotice error={error} />
      </div>
      {filtered.length === 0 ? (
        <p className={`mt-4 px-5 py-8 text-sm text-secondary ${adminList}`}>
          {videos.length === 0 ? "Nothing uploaded yet." : "No recordings match those filters."}
        </p>
      ) : (
        <div className="mt-4 space-y-8">
          {groups.map((group) => (
            <section key={group.courseId}>
              {course === "all" ? (
                <h2 className="mb-3 text-sm font-medium text-primary">{COURSES[group.courseId].name}</h2>
              ) : null}
              <div className="space-y-5">
                {group.weeks.map((weekGroup) => (
                  <div key={`${group.courseId}-${weekGroup.week}`}>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-medium text-secondary">
                        {weekLabel(weekGroup.week, weekGroup.title)}
                      </p>
                      <input
                        key={`${group.courseId}-${weekGroup.week}-${weekGroup.title}`}
                        defaultValue={weekGroup.title}
                        placeholder="optional week name"
                        className="h-8 w-40 rounded-md border border-primary/15 bg-background px-2 text-[13px] text-primary outline-none placeholder:text-secondary focus-visible:ring-1 focus-visible:ring-primary/30"
                        onBlur={(event) => {
                          const next = event.currentTarget.value.trim();
                          const current = weekGroup.title?.trim() ?? "";
                          const first = weekGroup.lessons[0];
                          if (!first || next === current) return;
                          void act(first.id, { weekTitle: next, week: weekGroup.week });
                        }}
                      />
                    </div>
                    <ul className={adminList}>
                      {weekGroup.lessons.map((video, index) => {
                        const poster = posterSrc(video, "admin");
                        const stamp = stills[video.id];
                        const maxWeek = Math.max(
                          ...videos.filter((item) => item.courseId === video.courseId).map((item) => item.week),
                          1,
                        );
                        return (
                          <li
                            key={video.id}
                            className="flex items-center gap-3 px-3 py-2.5 transition-colors duration-150 hover:bg-primary/[0.02] sm:px-4"
                          >
                            <span className="relative block aspect-video w-16 shrink-0 overflow-hidden rounded-md bg-black sm:w-20">
                              {poster ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={stamp ? `${poster}?v=${stamp}` : poster}
                                  alt=""
                                  className="size-full object-cover"
                                  onError={(event) => {
                                    event.currentTarget.style.visibility = "hidden";
                                  }}
                                />
                              ) : null}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] tabular-nums text-secondary">
                                  {lessonCode(video.week, index)}
                                </span>
                                <p className="text-sm font-medium text-primary">{video.title}</p>
                                {video.isFree ? <span className={adminStatusChip}>free</span> : null}
                                <span className={adminStatusChip}>{video.status}</span>
                              </div>
                              <p className="mt-1 text-[13px] text-secondary">
                                {formatDuration(video.durationSec) || "—"}
                                <span className="mx-1.5 text-primary/20">·</span>
                                {video.createdAt.slice(0, 10)}
                              </p>
                              {video.error ? <p className="mt-1 truncate text-[13px] text-error">{video.error}</p> : null}
                              {video.status === "queued" || video.status === "processing" || video.status === "uploading" ? (
                                <div className="mt-2 max-w-sm">
                                  <div className="flex items-center justify-between gap-3 text-[11px] text-secondary">
                                    <span className="truncate">{video.progressLabel || video.status}</span>
                                    <span className="tabular-nums">{Math.max(0, Math.min(100, video.progressPct ?? 0))}%</span>
                                  </div>
                                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-primary/[0.08]">
                                    <div
                                      className="h-full rounded-full bg-accent transition-[width] duration-300"
                                      style={{ width: `${Math.max(4, Math.min(100, video.progressPct ?? 0))}%` }}
                                    />
                                  </div>
                                </div>
                              ) : null}
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                              <select
                                value={video.week}
                                disabled={busy === video.id}
                                aria-label="Week"
                                className="h-9 rounded-full border-0 bg-transparent px-2 text-[13px] text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] outline-none"
                                onChange={(event) => void act(video.id, { week: Number(event.target.value) })}
                              >
                                {Array.from({ length: maxWeek + 1 }, (_, option) => option + 1).map((value) => (
                                  <option key={value} value={value}>
                                    Week {value}
                                  </option>
                                ))}
                              </select>
                              {video.status === "ready" ? (
                                <Link href={`/learn/${video.courseId}/${video.slug}`} className={adminGhostBtn}>
                                  Play
                                </Link>
                              ) : null}
                              <input
                                ref={(node) => {
                                  if (node) stillPickers.current.set(video.id, node);
                                  else stillPickers.current.delete(video.id);
                                }}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  event.target.value = "";
                                  if (file) void replaceStill(video, file);
                                }}
                              />
                              <button
                                type="button"
                                disabled={busy === video.id}
                                className={adminGhostBtn}
                                onClick={() => stillPickers.current.get(video.id)?.click()}
                              >
                                Still
                              </button>
                              <button
                                type="button"
                                disabled={!canReorder || busy === video.id || bounds.first.has(video.id)}
                                aria-label="Move earlier in this week"
                                title={canReorder ? "Move earlier in this week" : "Clear status/search to reorder"}
                                className={adminIconBtn}
                                onClick={() => void move(video.id, "up")}
                              >
                                <ChevronUp className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={!canReorder || busy === video.id || bounds.last.has(video.id)}
                                aria-label="Move later in this week"
                                title={canReorder ? "Move later in this week" : "Clear status/search to reorder"}
                                className={adminIconBtn}
                                onClick={() => void move(video.id, "down")}
                              >
                                <ChevronDown className="size-3.5" />
                              </button>
                              {video.status === "error" ? (
                                <button
                                  type="button"
                                  disabled={busy === video.id}
                                  className={adminGhostBtn}
                                  onClick={() => void act(video.id, { retry: true })}
                                >
                                  Retry
                                </button>
                              ) : null}
                              <button
                                type="button"
                                disabled={busy === video.id}
                                className={adminGhostBtn}
                                onClick={() => {
                                  if (!window.confirm(`Delete “${video.title}”? Master, HLS, and the row go.`)) return;
                                  void act(video.id, "DELETE");
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function sortVideos(list: Video[]) {
  return list.slice().sort((a, b) => {
    const course = a.courseId.localeCompare(b.courseId);
    if (course) return course;
    if (a.week !== b.week) return a.week - b.week;
    return a.sortOrder - b.sortOrder;
  });
}

function swapInCourse(list: Video[], id: string, direction: "up" | "down") {
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) return list;
  const current = list[index];
  if (!current) return list;
  let nextIndex = -1;
  if (direction === "up") {
    for (let i = index - 1; i >= 0; i--) {
      if (list[i]?.courseId === current.courseId && list[i]?.week === current.week) {
        nextIndex = i;
        break;
      }
    }
  } else {
    for (let i = index + 1; i < list.length; i++) {
      if (list[i]?.courseId === current.courseId && list[i]?.week === current.week) {
        nextIndex = i;
        break;
      }
    }
  }
  if (nextIndex < 0) return list;
  const copy = list.slice();
  const other = copy[nextIndex];
  if (!other) return list;
  copy[index] = { ...other, sortOrder: current.sortOrder };
  copy[nextIndex] = { ...current, sortOrder: other.sortOrder };
  return copy;
}

function putFile(url: string, file: File, contentType: string) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`R2 upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("R2 upload failed."));
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.send(file);
  });
}
