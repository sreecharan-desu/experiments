"use client";

import { useEffect, useState } from "react";
import type { Video } from "@/lib/videos";
import { AdminUploadForm } from "./upload-form";
import { VideosTable } from "./videos-table";

function sortVideos(videos: Video[]) {
  return videos.slice().sort((a, b) => {
    const course = a.courseId.localeCompare(b.courseId);
    if (course) return course;
    if (a.week !== b.week) return a.week - b.week;
    return a.sortOrder - b.sortOrder;
  });
}

export function RecordingsWorkspace({
  initialVideos,
  r2Ready,
}: {
  initialVideos: Video[];
  r2Ready: boolean;
}) {
  const [videos, setVideos] = useState(initialVideos);
  const [uploadOpen, setUploadOpen] = useState(initialVideos.length === 0);

  const live = videos.some(
    (video) => video.status === "queued" || video.status === "processing" || video.status === "uploading",
  );

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      void fetch("/api/admin/videos", { cache: "no-store" })
        .then((response) => response.json() as Promise<{ videos?: Video[] }>)
        .then((data) => {
          if (data.videos) setVideos(data.videos);
        })
        .catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [live]);

  return (
    <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        {r2Ready ? (
          <details
            open={uploadOpen}
            onToggle={(event) => setUploadOpen(event.currentTarget.open)}
            className="rounded-xl border border-primary/[0.08] bg-card"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-primary marker:content-none [&::-webkit-details-marker]:hidden">
              <span>Upload</span>
              <span className="text-xs text-secondary">{uploadOpen ? "Hide" : "Open"}</span>
            </summary>
            <div className="border-t border-primary/[0.06] px-4 pb-4">
              <AdminUploadForm
                videos={videos}
                onQueued={(video) => {
                  setVideos((current) => sortVideos([...current.filter((item) => item.id !== video.id), video]));
                  setUploadOpen(false);
                }}
              />
            </div>
          </details>
        ) : (
          <p className="text-sm text-error">Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET.</p>
        )}
      </aside>
      <VideosTable videos={videos} onChange={setVideos} />
    </div>
  );
}
