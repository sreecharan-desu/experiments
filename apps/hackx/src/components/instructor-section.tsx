import React from "react";

export function InstructorSection() {
  return (
    <section id="instructor" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 scroll-mt-20">
      <div className="rounded-3xl border border-primary/[0.08] bg-card/60 backdrop-blur-sm p-8 sm:p-12 transition-all duration-300 hover:border-primary/20 hover:shadow-primary/[0.03]">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-secondary">instructor</p>
          <h2 className="font-display mt-3 text-3xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
            Meet your instructor.
          </h2>
          <p className="mt-4 text-pretty text-base sm:text-lg leading-relaxed text-secondary">
            Built by engineers who have worked across large-scale distributed systems, machine learning pipelines, and production codebases.
          </p>
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/[0.04] px-4 py-2 text-xs font-medium text-primary">
            <span className="size-2 rounded-full bg-accent animate-pulse" />
            Instructor profile &amp; deep-dive sessions coming soon
          </div>
        </div>
      </div>
    </section>
  );
}
