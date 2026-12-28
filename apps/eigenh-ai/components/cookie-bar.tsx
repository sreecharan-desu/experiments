"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function CookieBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const gpc =
      typeof navigator !== "undefined" &&
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ===
        true;
    if (gpc) return;
    const choice = localStorage.getItem("eigenh_consent");
    if (!choice) setVisible(true);
    const reopen = () => setVisible(true);
    window.addEventListener("eigenh:cookie-reopen", reopen);
    return () => window.removeEventListener("eigenh:cookie-reopen", reopen);
  }, []);

  if (!visible) return null;

  const set = (value: "accept" | "decline") => {
    localStorage.setItem("eigenh_consent", value);
    window.dispatchEvent(new Event("eigenh:cookie-change"));
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-3xl rounded-xl border border-primary/10 bg-card p-4 shadow-xl sm:inset-x-auto sm:right-6 sm:left-auto"
    >
      <p className="text-sm text-secondary">
        We use cookies to measure how this site is used and to identify the practices that visit us.{" "}
        <Link href="/cookies" className="text-primary hover:underline">
          Read the Cookie Policy
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => set("decline")}
          className="h-9 rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)]"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => set("accept")}
          className="h-9 rounded-full bg-primary px-4 text-sm font-medium text-background"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
