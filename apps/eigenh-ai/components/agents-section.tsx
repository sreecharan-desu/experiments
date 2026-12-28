"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowIcon } from "@/components/pills";
import { agents } from "@/lib/site";
import { AgentPreviewStage } from "@/components/feature-previews";
import { CardMeta, ShowcaseCard } from "@/components/showcase-card";

export function AgentsSection() {
  return (
    <section className="relative isolate">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-secondary">
            The agent ecosystem
          </p>
          <h2 className="font-display mt-3 text-3xl font-medium tracking-tight text-primary sm:mt-4 sm:text-4xl lg:text-5xl">
            Five agents. One operating system.
          </h2>
          <p className="mt-3 max-w-2xl text-pretty text-base leading-relaxed text-secondary sm:mt-4 sm:text-lg">
            Each agent owns one part of the patient journey and works from the same call history,
            scheduling rules, and escalation paths your office approves. Three are live today.
          </p>
        </motion.div>

        {/* Mobile: one dense list */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-primary/[0.06] bg-card md:hidden">
          {agents.map((agent) => (
            <Link
              key={agent.slug}
              href={agent.href}
              className="flex items-center justify-between gap-3 border-b border-primary/[0.05] px-4 py-3.5 last:border-0 active:bg-primary/[0.02]"
            >
              <div className="min-w-0">
                <CardMeta tone={agent.status === "planned" ? "muted" : "live"}>
                  {agent.status === "planned" ? "Coming soon" : "Live"}
                </CardMeta>
                <p className="mt-1 text-[15px] font-medium tracking-tight text-primary">
                  {agent.name}
                </p>
              </div>
              <ArrowIcon className="size-4 shrink-0 text-primary/30" />
            </Link>
          ))}
        </div>

        {/* Desktop: illustrated cards */}
        <div className="mt-14 hidden gap-4 sm:grid-cols-2 md:grid xl:grid-cols-3">
          {agents.map((agent, i) => (
            <ShowcaseCard
              key={agent.slug}
              index={i}
              href={agent.href}
              meta={
                <CardMeta tone={agent.status === "planned" ? "muted" : "live"}>
                  {agent.status === "planned" ? "Coming soon" : "Live"}
                </CardMeta>
              }
              title={agent.name}
              body={agent.dek}
              darkPreview={agent.slug === "insurance-agent"}
              preview={<AgentPreviewStage agent={agent} />}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 }}
          className="mt-6 sm:mt-10"
        >
          <Link
            href="/agents"
            className="inline-flex items-center gap-1.5 text-sm text-secondary transition-colors hover:text-primary"
          >
            See all agents
            <ArrowIcon className="size-3.5" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
