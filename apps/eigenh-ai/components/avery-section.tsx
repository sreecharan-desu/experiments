"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Avery } from "@/components/avery";
import { ArrowIcon } from "@/components/pills";

export function AverySection() {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:py-24">
        <div className="grid items-end gap-6 overflow-hidden rounded-2xl border border-primary/[0.06] bg-[#042C53] px-5 pb-0 pt-8 text-[#F1EFE8] sm:gap-10 sm:px-10 sm:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:px-14 lg:pt-14">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10%" }}
            transition={{ duration: 0.5 }}
            className="max-w-xl pb-2 sm:pb-10 lg:pb-14"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#85B7EB]">
              Avery
            </p>
            <h2 className="font-display mt-3 text-[1.75rem] font-medium tracking-tight text-white sm:mt-4 sm:text-4xl lg:text-5xl">
              Meet Avery.
            </h2>
            <p className="mt-3 text-pretty text-[15px] leading-relaxed text-white/60 sm:mt-4 sm:text-lg">
              AI agents that answer patient calls around the clock, schedule into your
              practice-management system, and hand the complex cases to your team.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                href="/book-demo"
                className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-medium text-[#042C53] transition-opacity duration-150 hover:opacity-90"
              >
                Book a demo
              </Link>
              <Link
                href="/agents"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-white/20 px-6 text-sm font-medium text-white/80 transition-colors duration-150 hover:border-white/40 hover:text-white"
              >
                See the agents
                <ArrowIcon className="size-3.5" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="relative mx-auto flex h-[180px] w-full max-w-[280px] items-end justify-center sm:h-[280px] sm:max-w-[340px] lg:h-[320px] lg:max-w-none"
          >
            <Avery size="card" variant="paper" className="!h-[120%] !w-[120%] translate-y-[18%]" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
