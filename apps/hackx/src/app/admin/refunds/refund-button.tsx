"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminGhostBtn, adminPrimaryBtn } from "../fields";

export function RefundButton({
  purchaseId,
  email,
  course,
  refunded,
  keepAccess,
}: {
  purchaseId: string;
  email: string;
  course: string;
  refunded: boolean;
  keepAccess: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function post(body: Record<string, unknown>) {
    setError("");
    setBusy(String(body.keepAccess ?? body.revokeAccess ?? "refund"));
    try {
      const response = await fetch("/api/admin/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseId, ...body }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not update.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update.");
      setBusy("");
    }
  }

  if (refunded) {
    return (
      <div className="sm:text-right">
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => void post({ keepAccess: !keepAccess })}
          className={adminGhostBtn}
        >
          {busy ? "Saving…" : keepAccess ? "Revoke access" : "Restore access"}
        </button>
        {error ? <p className="mt-1 text-xs text-error">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5 sm:justify-end">
      <button
        type="button"
        disabled={Boolean(busy)}
        onClick={() => {
          if (!window.confirm(`Refund ${course} for ${email}? They lose the course immediately.`)) return;
          void post({ revokeAccess: true });
        }}
        className={adminPrimaryBtn}
      >
        {busy === "true" ? "Refunding…" : "Refund & revoke"}
      </button>
      <button
        type="button"
        disabled={Boolean(busy)}
        onClick={() => {
          if (!window.confirm(`Refund ${course} for ${email}? They keep the recordings.`)) return;
          void post({ revokeAccess: false });
        }}
        className={adminGhostBtn}
      >
        {busy === "false" ? "Refunding…" : "Keep access"}
      </button>
      {error ? <p className="w-full text-xs text-error sm:text-right">{error}</p> : null}
    </div>
  );
}
