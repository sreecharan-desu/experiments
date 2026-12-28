"use client";

import { useState } from "react";
import Link from "next/link";

export function LoginModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"email" | "workspace">("email");
  const [email, setEmail] = useState("");
  const [workspace, setWorkspace] = useState("");

  if (!open) return null;

  const continueEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    window.location.href = `mailto:support@eigenh.ai?subject=${encodeURIComponent("Workspace sign-in")}&body=${encodeURIComponent(email)}`;
  };

  const continueWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = workspace.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (!slug) return;
    window.open(`https://${slug}.eigenh.ai`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="fixed inset-0 z-[70] isolate">
      <button
        type="button"
        aria-label="Close login"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <div className="absolute left-1/2 top-1/2 w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-card p-6 shadow-xl ring-1 ring-primary/10">
        <h2 className="font-display text-2xl tracking-tight text-primary">Sign in</h2>
        <p className="mt-1 text-sm text-secondary">We&apos;ll take you to your workspace.</p>

        {mode === "email" ? (
          <form onSubmit={continueEmail} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-primary">
              Work email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourpractice.com"
                className="mt-1 h-11 w-full rounded-lg border border-primary/15 bg-background px-3 text-sm text-primary placeholder:text-secondary"
              />
            </label>
            <button
              type="submit"
              className="h-11 w-full rounded-full bg-primary text-sm font-medium text-background"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => setMode("workspace")}
              className="w-full text-sm text-primary/50 hover:text-primary"
            >
              Use your workspace URL instead
            </button>
          </form>
        ) : (
          <form onSubmit={continueWorkspace} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-primary">
              Workspace URL
              <input
                required
                value={workspace}
                onChange={(e) => setWorkspace(e.target.value)}
                placeholder="your-practice"
                className="mt-1 h-11 w-full rounded-lg border border-primary/15 bg-background px-3 text-sm text-primary placeholder:text-secondary"
              />
            </label>
            <p className="text-xs text-secondary">Enter the part that comes before .eigenh.ai.</p>
            <button
              type="submit"
              className="h-11 w-full rounded-full bg-primary text-sm font-medium text-background"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => setMode("email")}
              className="w-full text-sm text-primary/50 hover:text-primary"
            >
              Use work email instead
            </button>
          </form>
        )}

        <p className="mt-6 text-sm text-secondary">
          New to EigenH AI?{" "}
          <Link href="/book-demo" className="text-primary hover:underline" onClick={onClose}>
            Book a demo
          </Link>
        </p>
      </div>
    </div>
  );
}
