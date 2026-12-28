"use client";

import { useState } from "react";
import { SYLLABUS_IMAGES, trackLabel, type TrackId } from "@/lib/courses";
import type { SyllabusTrack } from "@/lib/syllabus";

export function CourseSyllabus({
  tracks,
  syllabi,
  showImages = true,
  payHref,
  embedded = false,
}: {
  tracks: TrackId[];
  syllabi: SyllabusTrack[];
  showImages?: boolean;
  payHref?: string;
  embedded?: boolean;
}) {
  const [active, setActive] = useState<TrackId>(tracks[0] ?? "dsa");
  const currentTrack = tracks.includes(active) ? active : tracks[0];
  if (!currentTrack) return null;
  const current = syllabi.find((item) => item.track === currentTrack);

  return (
    <section
      id="syllabus"
      className={
        embedded
          ? "w-full"
          : "mx-auto w-full max-w-7xl scroll-mt-24 px-4 pb-16 sm:px-6 sm:pb-24"
      }
    >
      <p className="text-sm font-medium text-secondary">Syllabus</p>
      <h2
        className={`font-display mt-2 tracking-tight text-primary ${
          embedded ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"
        }`}
      >
        What you&apos;ll work through
      </h2>
      <p className="mt-3 max-w-xl text-pretty text-base leading-relaxed text-secondary">
        {embedded ? "The live map for this course. Recordings will follow it." : "The live map for this course. Recordings follow it."}
      </p>

      {tracks.length > 1 ? (
        <div role="tablist" aria-label="Syllabus tracks" className="mt-8 flex flex-wrap gap-2">
          {tracks.map((track) => {
            const selected = track === currentTrack;
            return (
              <button
                key={track}
                type="button"
                role="tab"
                id={`syllabus-tab-${track}`}
                aria-selected={selected}
                aria-controls={`syllabus-panel-${track}`}
                onClick={() => setActive(track)}
                className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                  selected
                    ? "bg-accent text-white"
                    : "text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)] hover:bg-primary/[0.04]"
                }`}
              >
                {trackLabel(track)}
              </button>
            );
          })}
        </div>
      ) : null}

      {payHref ? (
        <a
          href={payHref}
          className="mt-4 inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04] lg:hidden"
        >
          {payHref.startsWith("#") ? "See price and pay" : "Open library"}
        </a>
      ) : null}

      {current ? (
        <div
          role="tabpanel"
          id={`syllabus-panel-${current.track}`}
          aria-labelledby={`syllabus-tab-${current.track}`}
          className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]"
        >
          <div className="rounded-2xl border border-primary/[0.08] bg-card p-5 sm:p-8">
            <h3 className="font-display text-2xl tracking-tight text-primary">{current.title}</h3>
            {current.note ? <p className="mt-2 text-sm leading-relaxed text-secondary">{current.note}</p> : null}
            <div className="mt-6 space-y-8">
              {current.topics.map((group) => (
                <div key={`${group.heading}-${group.items.join(",")}`}>
                  {group.heading ? <p className="text-sm font-medium text-primary">{group.heading}</p> : null}
                  <ol className={`space-y-1.5 text-sm leading-relaxed text-secondary ${group.heading ? "mt-3" : ""}`}>
                    {group.items.map((item, index) => (
                      <li key={item} className="flex gap-3">
                        <span className="w-5 shrink-0 tabular-nums text-primary/40">{index + 1}</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-8">
            {current.projects.length > 0 ? (
              <div className="rounded-2xl border border-primary/[0.08] bg-card p-5 sm:p-8">
                <h3 className="text-sm font-medium text-primary">Projects</h3>
                <ul className="mt-4 space-y-4">
                  {current.projects.map((project) => (
                    <li key={project.title}>
                      <p className="text-sm font-medium text-primary">
                        {project.title}
                        {project.difficulty ? (
                          <span className="ml-2 text-xs font-normal text-secondary">{project.difficulty}</span>
                        ) : null}
                      </p>
                      {project.features ? (
                        <p className="mt-1 text-sm leading-relaxed text-secondary">{project.features}</p>
                      ) : null}
                      {project.concepts ? (
                        <p className="mt-1 text-xs leading-relaxed text-secondary">Concepts: {project.concepts}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {current.resources.length > 0 ? (
              <div className="rounded-2xl border border-primary/[0.08] bg-card p-5 sm:p-8">
                <h3 className="text-sm font-medium text-primary">Resources</h3>
                <ul className="mt-4 space-y-2 text-sm">
                  {current.resources.map((resource) => (
                    <li key={resource.title}>
                      {resource.url ? (
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-secondary underline decoration-primary/20 underline-offset-4 hover:text-primary hover:decoration-primary"
                        >
                          {resource.title}
                        </a>
                      ) : (
                        <span className="text-secondary">{resource.title}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {showImages ? (
        <figure className="mt-8 overflow-hidden rounded-2xl border border-primary/[0.08] bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={currentTrack}
            src={SYLLABUS_IMAGES[currentTrack]}
            alt=""
            width={1600}
            height={900}
            loading="lazy"
            className="h-auto w-full"
          />
          <figcaption className="sr-only">{trackLabel(currentTrack)} syllabus map</figcaption>
        </figure>
      ) : null}
    </section>
  );
}
