"use client";

import { useState } from "react";
import { COURSE_LIST, type CourseId } from "@/lib/courses";
import type { Video } from "@/lib/videos";
import { adminInput, adminLabel, adminPrimaryBtn } from "../fields";
import { AdminNotice } from "../notice";

export function AdminUploadForm({
  videos,
  onQueued,
}: {
  videos: Video[];
  onQueued: (video: Video) => void;
}) {
  const [courseId, setCourseId] = useState<CourseId>(COURSE_LIST[0].id);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [week, setWeek] = useState(1);
  const [isFree, setIsFree] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [still, setStill] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!file) {
      setError("Pick a master recording.");
      return;
    }
    setBusy(true);
    setStatus("Requesting upload…");
    try {
      const created = await fetch("/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          title,
          slug,
          isFree,
          week,
          contentType: file.type || "application/octet-stream",
          filename: file.name,
          stillContentType: still ? still.type || "image/jpeg" : undefined,
        }),
      });
      const data = (await created.json()) as {
        error?: string;
        putUrl?: string;
        stillPutUrl?: string;
        stillKey?: string;
        contentType?: string;
        video?: Video;
      };
      if (!created.ok || !data.putUrl || !data.video) {
        throw new Error(data.error || "Could not start upload.");
      }

      setStatus("Uploading to R2…");
      await putFile(data.putUrl, file, data.contentType || file.type || "application/octet-stream", (pct) => {
        setStatus(`Uploading to R2… ${pct}%`);
      });
      if (still && data.stillPutUrl && data.stillKey) {
        setStatus("Uploading still…");
        await putFile(data.stillPutUrl, still, still.type || "image/jpeg", () => undefined);
        await fetch(`/api/admin/videos/${data.video.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ thumbKey: data.stillKey }),
        });
      }

      setStatus("Queuing transcode…");
      const done = await fetch(`/api/admin/videos/${data.video.id}/complete`, { method: "POST" });
      const queued = (await done.json()) as { error?: string; video?: Video };
      if (!done.ok) throw new Error(queued.error || "Could not queue transcode.");

      const next = queued.video ?? { ...data.video, status: "queued" as const };
      setTitle("");
      setSlug("");
      setIsFree(false);
      setFile(null);
      setStill(null);
      setStatus("");
      onQueued(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="pt-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={adminLabel}>
          Course
          <select
            value={courseId}
            onChange={(event) => {
              setCourseId(event.target.value as CourseId);
              setWeek(1);
            }}
            className={adminInput}
          >
            {COURSE_LIST.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </label>
        <label className={adminLabel}>
          Week
          <select
            value={week}
            onChange={(event) => setWeek(Number(event.target.value))}
            className={adminInput}
          >
            {weekOptions(videos, courseId).map((value) => (
              <option key={value} value={value}>
                Week {value}
              </option>
            ))}
          </select>
        </label>
        <label className={adminLabel}>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} required className={adminInput} />
        </label>
        <label className={adminLabel}>
          Slug
          <input
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="optional, from title"
            className={`${adminInput} font-mono`}
          />
        </label>
        <label className={adminLabel}>
          Master file
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            required
            className="mt-1.5 w-full text-sm text-secondary file:mr-3 file:h-9 file:rounded-full file:border-0 file:bg-primary file:px-4 file:text-sm file:font-medium file:text-background"
          />
        </label>
        <label className={adminLabel}>
          Still (optional)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setStill(event.target.files?.[0] ?? null)}
            className="mt-1.5 w-full text-sm text-secondary file:mr-3 file:h-9 file:rounded-full file:border-0 file:bg-primary file:px-4 file:text-sm file:font-medium file:text-background"
          />
        </label>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm text-primary">
        <input type="checkbox" checked={isFree} onChange={(event) => setIsFree(event.target.checked)} />
        Free preview (signed in, no purchase)
      </label>
      <div className="mt-4">
        <AdminNotice error={error} status={status} />
      </div>
      <button type="submit" disabled={busy} className={`mt-5 ${adminPrimaryBtn}`}>
        {busy ? "Working…" : "Upload"}
      </button>
    </form>
  );
}

function weekOptions(videos: Video[], courseId: CourseId) {
  const max = videos.filter((video) => video.courseId === courseId).reduce((n, video) => Math.max(n, video.week), 1);
  return Array.from({ length: max + 1 }, (_, index) => index + 1);
}

function putFile(url: string, file: File, contentType: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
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
