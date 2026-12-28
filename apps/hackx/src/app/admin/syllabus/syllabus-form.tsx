"use client";

import { useMemo, useState } from "react";
import { TRACK_IDS, trackLabel, type TrackId } from "@/lib/courses";
import {
  emptyGroup,
  emptyProject,
  emptyResource,
  type SyllabusTrack,
} from "@/lib/syllabus";
import { adminArea, adminCard, adminInput, adminLabel, adminPrimaryBtn, adminQuietBtn, adminSegment, adminSegmentTab } from "../fields";
import { AdminNotice } from "../notice";

export function SyllabusForm({ initial }: { initial: SyllabusTrack[] }) {
  const [tracks, setTracks] = useState<Record<TrackId, SyllabusTrack>>(() => {
    const next = {} as Record<TrackId, SyllabusTrack>;
    for (const track of initial) next[track.track] = structuredClone(track);
    return next;
  });
  const [active, setActive] = useState<TrackId>(TRACK_IDS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const current = tracks[active];

  const counts = useMemo(() => {
    const topics = current.topics.reduce((sum, group) => sum + group.items.filter(Boolean).length, 0);
    return {
      topics,
      projects: current.projects.filter((item) => item.title.trim()).length,
      resources: current.resources.filter((item) => item.title.trim()).length,
    };
  }, [current]);

  function patch(next: SyllabusTrack) {
    setTracks((prev) => ({ ...prev, [next.track]: next }));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/admin/syllabus", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current),
      });
      const data = (await response.json()) as { error?: string; track?: SyllabusTrack };
      if (!response.ok || !data.track) throw new Error(data.error || "Could not save syllabus.");
      patch(data.track);
      setStatus("Saved. Course previews pick this up immediately.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save syllabus.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void save(event)}>
      <div className={adminSegment}>
        {TRACK_IDS.map((track) => {
          const selected = track === active;
          return (
            <button
              key={track}
              type="button"
              onClick={() => {
                setActive(track);
                setError("");
                setStatus("");
              }}
              className={adminSegmentTab(selected)}
            >
              {trackLabel(track)}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-secondary">
        {trackLabel(active)} is used on{" "}
        {active === "dsa" ? "both courses" : active === "development" ? "dsa + dev" : "ai/ml + dsa"}. {counts.topics}{" "}
        topics · {counts.projects} projects · {counts.resources} resources.
      </p>

      <div className="mt-5 space-y-3">
        <div className={adminCard}>
          <p className="text-sm font-medium text-secondary">Track</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className={adminLabel}>
              Label
              <input
                value={current.title}
                onChange={(event) => patch({ ...current, title: event.target.value })}
                className={adminInput}
              />
            </label>
            <label className={`${adminLabel} sm:col-span-2`}>
              Note
              <input
                value={current.note}
                onChange={(event) => patch({ ...current, note: event.target.value })}
                placeholder="Optional, under topics"
                className={adminInput}
              />
            </label>
          </div>
        </div>

        {current.topics.map((group, groupIndex) => (
          <div key={groupIndex} className={adminCard}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-secondary">
                Topics {current.topics.length > 1 ? groupIndex + 1 : ""}
              </p>
              {current.topics.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      ...current,
                      topics: current.topics.filter((_, index) => index !== groupIndex),
                    })
                  }
                  className={adminQuietBtn}
                >
                  Remove group
                </button>
              ) : null}
            </div>
            <label className={`mt-3 ${adminLabel}`}>
              Heading
              <input
                value={group.heading}
                onChange={(event) => {
                  const topics = current.topics.slice();
                  topics[groupIndex] = { ...group, heading: event.target.value };
                  patch({ ...current, topics });
                }}
                placeholder="Optional, like Basics"
                className={adminInput}
              />
            </label>
            <label className={`mt-3 ${adminLabel}`}>
              One topic per line
              <textarea
                value={group.items.join("\n")}
                onChange={(event) => {
                  const topics = current.topics.slice();
                  topics[groupIndex] = { ...group, items: event.target.value.split("\n") };
                  patch({ ...current, topics });
                }}
                className={adminArea}
              />
            </label>
          </div>
        ))}

        <button
          type="button"
          onClick={() => patch({ ...current, topics: [...current.topics, emptyGroup()] })}
          className={adminQuietBtn}
        >
          Add topic group
        </button>

        <div className={adminCard}>
          <p className="text-sm font-medium text-secondary">Projects</p>
          <div className="mt-3 space-y-4">
            {current.projects.map((project, index) => (
              <div key={index} className="border-t border-primary/[0.06] pt-4 first:border-t-0 first:pt-0">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] font-medium text-secondary">Project {index + 1}</p>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        ...current,
                        projects: current.projects.filter((_, itemIndex) => itemIndex !== index),
                      })
                    }
                    className={adminQuietBtn}
                  >
                    Remove
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className={adminLabel}>
                    Title
                    <input
                      value={project.title}
                      onChange={(event) => {
                        const projects = current.projects.slice();
                        projects[index] = { ...project, title: event.target.value };
                        patch({ ...current, projects });
                      }}
                      className={adminInput}
                    />
                  </label>
                  <label className={adminLabel}>
                    Difficulty
                    <input
                      value={project.difficulty}
                      onChange={(event) => {
                        const projects = current.projects.slice();
                        projects[index] = { ...project, difficulty: event.target.value };
                        patch({ ...current, projects });
                      }}
                      placeholder="Easy, Hard, Capstone"
                      className={adminInput}
                    />
                  </label>
                  <label className={`${adminLabel} sm:col-span-2`}>
                    Features
                    <textarea
                      value={project.features}
                      onChange={(event) => {
                        const projects = current.projects.slice();
                        projects[index] = { ...project, features: event.target.value };
                        patch({ ...current, projects });
                      }}
                      className={adminArea}
                    />
                  </label>
                  <label className={adminLabel}>
                    Concepts
                    <input
                      value={project.concepts}
                      onChange={(event) => {
                        const projects = current.projects.slice();
                        projects[index] = { ...project, concepts: event.target.value };
                        patch({ ...current, projects });
                      }}
                      className={adminInput}
                    />
                  </label>
                  <label className={adminLabel}>
                    Focus
                    <input
                      value={project.focus}
                      onChange={(event) => {
                        const projects = current.projects.slice();
                        projects[index] = { ...project, focus: event.target.value };
                        patch({ ...current, projects });
                      }}
                      className={adminInput}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => patch({ ...current, projects: [...current.projects, emptyProject()] })}
            className={`mt-4 ${adminQuietBtn}`}
          >
            Add project
          </button>
        </div>

        <div className={adminCard}>
          <p className="text-sm font-medium text-secondary">Resources</p>
          <div className="mt-3 space-y-3">
            {current.resources.map((item, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <label className={adminLabel}>
                  Title
                  <input
                    value={item.title}
                    onChange={(event) => {
                      const resources = current.resources.slice();
                      resources[index] = { ...item, title: event.target.value };
                      patch({ ...current, resources });
                    }}
                    className={adminInput}
                  />
                </label>
                <label className={adminLabel}>
                  URL
                  <input
                    value={item.url}
                    onChange={(event) => {
                      const resources = current.resources.slice();
                      resources[index] = { ...item, url: event.target.value };
                      patch({ ...current, resources });
                    }}
                    placeholder="https://"
                    className={adminInput}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      ...current,
                      resources: current.resources.filter((_, itemIndex) => itemIndex !== index),
                    })
                  }
                  className={`self-end pb-1.5 text-left ${adminQuietBtn}`}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => patch({ ...current, resources: [...current.resources, emptyResource()] })}
            className={`mt-4 ${adminQuietBtn}`}
          >
            Add resource
          </button>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-primary/[0.06] bg-background/90 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <AdminNotice error={error} status={status} />
          <button type="submit" disabled={busy} className={`${adminPrimaryBtn} sm:ml-auto`}>
            {busy ? "Saving…" : `Save ${trackLabel(active)}`}
          </button>
        </div>
      </div>
    </form>
  );
}
