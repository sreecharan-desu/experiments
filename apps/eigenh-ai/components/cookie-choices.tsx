"use client";

import { useEffect, useState } from "react";
import { RichText } from "@/components/rich-text";

const STRINGS = {
  accepted:
    "Current choice: analytics and marketing cookies are **allowed** on this browser.",
  declined:
    "Current choice: analytics and marketing cookies are **declined** on this browser.",
  unset: "You have not made a choice on this browser yet.",
  gpc: "Your browser is sending a Global Privacy Control signal, and EigenH AI has honored it. Analytics and marketing technologies are not loaded on this browser, and no choice below can override that.",
  fallback:
    "Your current choice appears here when JavaScript is enabled. Without it, use your browser's cookie settings.",
} as const;

function readChoice(): "accept" | "decline" | null {
  try {
    const value = localStorage.getItem("eigenh_consent");
    if (value === "accept" || value === "decline") return value;
  } catch {
    /* storage unavailable */
  }
  return null;
}

export function CookieChoices() {
  const [status, setStatus] = useState<string>(STRINGS.fallback);
  const [gpc, setGpc] = useState(false);

  useEffect(() => {
    const hasGpc =
      typeof navigator !== "undefined" &&
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ===
        true;
    const update = () => {
      if (hasGpc) {
        setGpc(true);
        setStatus(STRINGS.gpc);
        return;
      }
      const choice = readChoice();
      setStatus(
        choice === "accept"
          ? STRINGS.accepted
          : choice === "decline"
            ? STRINGS.declined
            : STRINGS.unset,
      );
    };
    update();
    window.addEventListener("eigenh:cookie-change", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("eigenh:cookie-change", update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return (
    <div id="choices" className="rounded-2xl border border-primary/[0.08] bg-card p-5">
      <p className="text-sm leading-relaxed text-secondary">
        <RichText text={status} />
      </p>
      {gpc ? null : (
        <button
          type="button"
          className="mt-4 inline-flex h-10 items-center rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] hover:bg-primary/[0.04]"
          onClick={() => window.dispatchEvent(new Event("eigenh:cookie-reopen"))}
        >
          Review cookie choices
        </button>
      )}
    </div>
  );
}
