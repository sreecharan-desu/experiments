"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminCard, adminGhostBtn, adminInput, adminLabel, adminPrimaryBtn } from "../fields";
import { AdminNotice } from "../notice";

export function AdminsForm({ currentEmail }: { currentEmail: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not add admin.");
      setEmail("");
      setBusy(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add admin.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className={adminCard}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className={`min-w-0 flex-1 ${adminLabel}`}>
          Google email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            placeholder="name@gmail.com"
            className={adminInput}
          />
        </label>
        <button
          type="submit"
          disabled={busy || email.trim().toLowerCase() === currentEmail.toLowerCase()}
          className={adminPrimaryBtn}
        >
          {busy ? "Adding…" : "Add admin"}
        </button>
      </div>
      <div className="mt-3">
        <AdminNotice error={error} />
      </div>
    </form>
  );
}

export function RemoveAdminButton({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setError("");
    if (!window.confirm(`Remove admin access for ${email}?`)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/admins", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not remove admin.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove admin.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" disabled={busy} onClick={() => void remove()} className={adminGhostBtn}>
        {busy ? "Removing…" : "Remove"}
      </button>
      {error ? <p className="mt-1 text-xs text-error">{error}</p> : null}
    </div>
  );
}
