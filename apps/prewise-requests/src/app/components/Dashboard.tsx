"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Action, Status, User } from "@/lib/domain/types";
import { STATUSES } from "@/lib/domain/types";
import { api, ApiError, type RequestDetail, type RequestView } from "./api";

const ACTION_LABEL: Record<Action, string> = {
  submit: "Submit for review",
  approve: "Approve",
  reject: "Reject",
  cancel: "Cancel request",
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Dashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState<string>("");
  const [requests, setRequests] = useState<RequestView[]>([]);
  const [filter, setFilter] = useState<Status | "All">("All");
  const [selected, setSelected] = useState<RequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const user = users.find((u) => u.id === userId);

  useEffect(() => {
    api.users().then((list) => {
      setUsers(list);
      const saved = localStorage.getItem("userId");
      setUserId(list.some((u) => u.id === saved) ? saved! : list[0].id);
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      setRequests(await api.list(userId));
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    localStorage.setItem("userId", userId);
    setSelected(null);
    setFilter("All");
    refresh();
  }, [userId, refresh]);

  const counts = useMemo(() => {
    const c = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
    for (const r of requests) c[r.status]++;
    return c;
  }, [requests]);

  const visibleStatuses = user?.role === "Reviewer" ? STATUSES.filter((s) => s !== "Draft") : STATUSES;
  const shown = filter === "All" ? requests : requests.filter((r) => r.status === filter);

  async function open(id: string) {
    try {
      setSelected(await api.get(userId, id));
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    }
  }

  async function runAction(id: string, action: Action) {
    try {
      const updated = await api.transition(userId, id, action);
      setNotice({ kind: "ok", text: `Request is now ${updated.status}.` });
      await refresh();
      await open(id);
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    }
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden>RD</span>
          <div>
            <h1>Request Desk</h1>
            <p className="muted">Create, submit and review requests</p>
          </div>
        </div>
        <label className="user-picker">
          <span className="muted">Acting as</span>
          <select value={userId} onChange={(e) => setUserId(e.target.value)}>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      {notice && (
        <div className={`notice ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
          <span>{notice.text}</span>
          <button className="link" onClick={() => setNotice(null)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}

      <section className="stats" aria-label="Requests by status">
        {visibleStatuses.map((s) => (
          <button
            key={s}
            className={`stat ${filter === s ? "active" : ""}`}
            onClick={() => setFilter(filter === s ? "All" : s)}
          >
            <span className={`dot ${s.toLowerCase()}`} />
            <span className="stat-label">{s}</span>
            <strong>{counts[s]}</strong>
          </button>
        ))}
      </section>

      <main className="grid">
        <div className="column">
          {user?.role === "Creator" && (
            <CreateForm
              userId={userId}
              onCreated={async (r) => {
                setNotice({ kind: "ok", text: `Draft "${r.title}" created.` });
                await refresh();
                await open(r.id);
              }}
            />
          )}

          <section className="card">
            <div className="card-head">
              <h2>{user?.role === "Reviewer" ? "Requests to review" : "My requests"}</h2>
              <span className="muted">
                {filter === "All" ? `${requests.length} total` : `${shown.length} ${filter}`}
              </span>
            </div>
            {loading ? (
              <p className="muted pad">Loading…</p>
            ) : shown.length === 0 ? (
              <p className="muted pad">
                {user?.role === "Reviewer"
                  ? "Nothing here yet. Submitted requests show up for review."
                  : "No requests yet. Create a draft above to get started."}
              </p>
            ) : (
              <ul className="list">
                {shown.map((r) => (
                  <li key={r.id}>
                    <button
                      className={`row ${selected?.id === r.id ? "selected" : ""}`}
                      onClick={() => open(r.id)}
                    >
                      <div className="row-main">
                        <span className="row-title">{r.title}</span>
                        <span className="muted small">Updated {fmt(r.updatedAt)}</span>
                      </div>
                      <StatusBadge status={r.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="column">
          {selected ? (
            <section className="card detail">
              <div className="card-head">
                <h2>{selected.title}</h2>
                <StatusBadge status={selected.status} />
              </div>
              <p className="description">{selected.description}</p>
              <dl className="meta">
                <dt>Created by</dt>
                <dd>{users.find((u) => u.id === selected.createdBy)?.name ?? selected.createdBy}</dd>
                <dt>Created</dt>
                <dd>{fmt(selected.createdAt)}</dd>
              </dl>
              {selected.availableActions.length > 0 ? (
                <div className="actions">
                  {selected.availableActions.map((a) => (
                    <button
                      key={a}
                      className={`btn ${a === "approve" || a === "submit" ? "primary" : a === "reject" ? "danger" : "ghost"}`}
                      onClick={() => runAction(selected.id, a)}
                    >
                      {ACTION_LABEL[a]}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted small">No actions available to you for this request.</p>
              )}
              <h3>History</h3>
              <ol className="timeline">
                {selected.history.map((h) => (
                  <li key={h.id}>
                    <span className={`dot ${h.to.toLowerCase()}`} />
                    <div>
                      <strong>{h.from ? `${h.from} → ${h.to}` : `Created as ${h.to}`}</strong>
                      <span className="muted small">
                        {users.find((u) => u.id === h.actorId)?.name ?? h.actorId} · {fmt(h.at)}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <section className="card empty">
              <p className="muted">Select a request to see its details, actions and history.</p>
            </section>
          )}
        </aside>
      </main>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge ${status.toLowerCase()}`}>{status}</span>;
}

function CreateForm({ userId, onCreated }: { userId: string; onCreated: (r: RequestView) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const created = await api.create(userId, { title, description });
      setTitle("");
      setDescription("");
      onCreated(created);
    } catch (err) {
      const fields: Record<string, string> = err instanceof ApiError ? err.fieldErrors() : {};
      setErrors(fields.title || fields.description ? fields : { form: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <div className="card-head">
        <h2>New request</h2>
        <span className="muted small">Saved as a draft</span>
      </div>
      <label>
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Laptop for new designer"
          aria-invalid={!!errors.title}
        />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </label>
      <label>
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="What do you need and why?"
          aria-invalid={!!errors.description}
        />
        {errors.description && <span className="field-error">{errors.description}</span>}
      </label>
      {errors.form && <span className="field-error">{errors.form}</span>}
      <button className="btn primary" disabled={busy}>
        {busy ? "Saving…" : "Create draft"}
      </button>
    </form>
  );
}
