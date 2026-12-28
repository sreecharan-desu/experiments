"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Login failed.");
        setBusy(false);
        return;
      }
      const next = params.get("next") || "/chat";
      router.replace(next);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-5">
      <form onSubmit={submit} className="w-full max-w-[360px]">
        <div className="flex items-center gap-2.5 mb-8">
          <span className="brand-dot-static" />
          <div>
            <h1 className="text-[15px] font-semibold lowercase tracking-tight" style={{ color: "var(--text)" }}>
              nebula
            </h1>
            <p className="text-[11px] lowercase" style={{ color: "var(--text-dim)" }}>
              private access
            </p>
          </div>
        </div>

        <label className="field-label">email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="username"
          className="field-input"
          required
        />

        <label className="field-label mt-4">password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
          className="field-input"
          required
        />

        {error && (
          <p className="text-[12.5px] mt-4" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="primary-btn mt-6">
          {busy ? "signing in…" : "sign in"}
        </button>

        <p className="text-[11px] text-center mt-6 lowercase" style={{ color: "var(--text-faint)" }}>
          single-user access · sessions last 7 days
        </p>
      </form>
    </div>
  );
}
