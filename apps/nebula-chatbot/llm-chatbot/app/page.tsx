"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { ArrowRight, Sun, Moon } from "lucide-react";

export default function Landing() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <main className="landing">
      <button
        className="landing-theme"
        aria-label="Toggle theme"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      >
        {mounted && resolvedTheme === "dark" ? (
          <Sun className="w-[18px] h-[18px]" strokeWidth={1.6} />
        ) : (
          <Moon className="w-[18px] h-[18px]" strokeWidth={1.6} />
        )}
      </button>

      <div className="landing-inner">
        <div className="landing-brand">
          <span className="brand-dot-static" />
          <span>nebula</span>
        </div>

        <p className="landing-eyebrow">self-hosted · openai-compatible</p>

        <h1 className="landing-title">
          sreecharan&apos;s personal
          <br />
          self-hosted llm
        </h1>

        <p className="landing-sub">
          a tiny fleet of models running on my own oracle cloud boxes — chat,
          code, and live web search, all behind one openai-style api.
        </p>

        <div className="landing-actions">
          <Link href="/chat" className="landing-cta">
            get started
            <ArrowRight className="w-[16px] h-[16px]" strokeWidth={2} />
          </Link>
          <Link href="/keys" className="landing-ghost">
            api keys
          </Link>
        </div>

        <p className="landing-meta">qwen2.5 · hammer2.1 · web search · vercel + oracle cloud</p>
      </div>
    </main>
  );
}
