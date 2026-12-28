"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Clock, Heart } from "@/components/icons";
import { useLessonPlayer } from "@/components/lesson-player-context";
import { usePlayerSize } from "@/components/player-size";
import type { LessonComment } from "@/lib/comments";

const MAX_COMMENT_LENGTH = 2000;

type Sort = "top" | "new";

const TIMESTAMP = /\b(\d{1,2}):([0-5]\d)(?::([0-5]\d))?\b/g;

function stamp(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = String(total % 60).padStart(2, "0");
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${secs}`;
  return `${minutes}:${secs}`;
}

function since(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return "";
  const secs = Math.max(1, Math.floor((Date.now() - then) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

/** Turns `1:23` and `1:02:03` in a comment into buttons that move the player. */
function CommentBody({ text, onSeek }: { text: string; onSeek: (seconds: number) => void }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  let key = 0;

  for (const match of text.matchAll(TIMESTAMP)) {
    const index = match.index ?? 0;
    const [raw, a, b, c] = match;
    const seconds = c != null ? Number(a) * 3600 + Number(b) * 60 + Number(c) : Number(a) * 60 + Number(b);
    if (index > cursor) parts.push(text.slice(cursor, index));
    parts.push(
      <button
        key={`t-${key++}`}
        type="button"
        onClick={() => onSeek(seconds)}
        title={`Jump to ${raw}`}
        className="rounded px-1 font-mono text-[13px] text-accent transition-colors duration-150 hover:bg-accent/10 hover:underline"
      >
        {raw}
      </button>,
    );
    cursor = index + raw.length;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));

  return <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-secondary">{parts}</p>;
}

function Composer({
  value,
  onChange,
  onSubmit,
  onCancel,
  busy,
  placeholder,
  submitLabel,
  autoFocus = false,
}: {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  busy: boolean;
  placeholder: string;
  submitLabel: string;
  autoFocus?: boolean;
}) {
  const player = useLessonPlayer();
  const areaRef = useRef<HTMLTextAreaElement>(null);

  function insertTimestamp() {
    const at = stamp(player?.getTime() ?? 0);
    const area = areaRef.current;
    const needsSpace = value.length > 0 && !value.endsWith(" ") && !value.endsWith("\n");
    onChange(`${value}${needsSpace ? " " : ""}${at} `);
    area?.focus();
  }

  return (
    <div className="min-w-0 flex-1">
      <textarea
        ref={areaRef}
        value={value}
        autoFocus={autoFocus}
        rows={value.length > 90 ? 4 : 2}
        maxLength={MAX_COMMENT_LENGTH}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            onSubmit();
          }
        }}
        className="w-full resize-y rounded-xl border border-primary/[0.10] bg-transparent px-3 py-2.5 text-[14px] leading-relaxed text-primary placeholder:text-primary/30 focus:border-primary/25 focus:outline-none"
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={insertTimestamp}
          title="Insert the current time"
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium text-primary/50 transition-colors duration-150 hover:bg-primary/[0.04] hover:text-primary"
        >
          <Clock className="size-3.5" />
          Timestamp
        </button>
        <div className="ms-auto flex items-center gap-2">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-9 items-center rounded-full px-3 text-[13px] font-medium text-primary/50 transition-colors duration-150 hover:text-primary"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="button"
            onClick={onSubmit}
            disabled={busy || !value.trim()}
            className="inline-flex h-9 items-center rounded-full bg-accent px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Avatar({ name, image }: { name: string; image: string | null }) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        width={32}
        height={32}
        referrerPolicy="no-referrer"
        className="size-8 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/[0.07] text-[12px] font-medium text-primary/60">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

function threadHasVisible(comment: LessonComment, byParent: Map<string, LessonComment[]>): boolean {
  if (!comment.deleted) return true;
  return (byParent.get(comment.id) ?? []).some((child) => threadHasVisible(child, byParent));
}

export function LessonComments({
  videoId,
  initialComments,
  signedIn,
  isAdmin = false,
}: {
  videoId: string;
  initialComments: LessonComment[];
  signedIn: boolean;
  isAdmin?: boolean;
}) {
  const player = useLessonPlayer();
  const [playerSize] = usePlayerSize();
  const [comments, setComments] = useState(initialComments);
  const [sort, setSort] = useState<Sort>("top");
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const byParent = useMemo(() => {
    const map = new Map<string, LessonComment[]>();
    for (const comment of comments) {
      const key = comment.parentId ?? "root";
      const list = map.get(key);
      if (list) list.push(comment);
      else map.set(key, [comment]);
    }
    return map;
  }, [comments]);

  const roots = useMemo(() => {
    const list = (byParent.get("root") ?? []).filter((comment) => threadHasVisible(comment, byParent));
    if (sort === "top") {
      list.sort((a, b) => b.likeCount - a.likeCount || (a.createdAt < b.createdAt ? 1 : -1));
    } else {
      list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    }
    return list;
  }, [byParent, sort]);

  const visibleCount = comments.filter((comment) => !comment.deleted).length;

  function seek(seconds: number) {
    player?.seek(seconds);
  }

  async function send(url: string, init: RequestInit) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, init);
      const data = (await response.json()) as { comments?: LessonComment[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      if (data.comments) setComments(data.comments);
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function post(parentId: string | null, body: string) {
    const ok = await send("/api/learn/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId, parentId, body }),
    });
    if (!ok) return;
    if (parentId) {
      setReplyDraft("");
      setReplyTo(null);
    } else {
      setDraft("");
    }
  }

  async function saveEdit(id: string) {
    const ok = await send(`/api/learn/comments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: editDraft }),
    });
    if (ok) setEditing(null);
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this comment?")) return;
    await send(`/api/learn/comments/${id}`, { method: "DELETE" });
  }

  async function like(comment: LessonComment) {
    if (!signedIn) return;
    const optimistic = comments.map((item) =>
      item.id === comment.id
        ? { ...item, likedByMe: !item.likedByMe, likeCount: item.likeCount + (item.likedByMe ? -1 : 1) }
        : item,
    );
    setComments(optimistic);
    try {
      const response = await fetch(`/api/learn/comments/${comment.id}/like`, { method: "POST" });
      const data = (await response.json()) as { liked?: boolean; likeCount?: number; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save that.");
      setComments((current) =>
        current.map((item) =>
          item.id === comment.id
            ? { ...item, likedByMe: Boolean(data.liked), likeCount: Number(data.likeCount) || 0 }
            : item,
        ),
      );
    } catch (caught) {
      setComments(comments);
      setError(caught instanceof Error ? caught.message : "Could not save that.");
    }
  }

  function renderThread(comment: LessonComment, depth: number): ReactNode {
    if (!threadHasVisible(comment, byParent)) return null;
    const replies = (byParent.get(comment.id) ?? []).filter((reply) => threadHasVisible(reply, byParent));
    const isEditing = editing === comment.id;

    return (
      <li key={comment.id} className={depth > 0 ? "mt-4 border-s border-primary/[0.07] ps-3 sm:ps-4" : "mt-6"}>
        <div className="flex gap-3">
          {comment.deleted ? (
            <span className="size-8 shrink-0 rounded-full bg-primary/[0.04]" />
          ) : (
            <Avatar name={comment.authorName} image={comment.authorImage} />
          )}
          <div className="min-w-0 flex-1">
            {comment.deleted ? (
              <p className="text-[13px] italic text-primary/35">Comment removed.</p>
            ) : (
              <>
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[13px] font-medium text-primary">{comment.authorName}</span>
                  {comment.authorIsAdmin ? (
                    <span className="rounded-full bg-accent/12 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-accent">
                      hackx
                    </span>
                  ) : null}
                  <span className="text-[11px] text-primary/35" suppressHydrationWarning>
                    {since(comment.createdAt)}
                    {comment.editedAt ? " · edited" : ""}
                  </span>
                </p>

                {isEditing ? (
                  <div className="mt-2 flex">
                    <Composer
                      value={editDraft}
                      onChange={setEditDraft}
                      onSubmit={() => void saveEdit(comment.id)}
                      onCancel={() => setEditing(null)}
                      busy={busy}
                      placeholder="Edit your comment"
                      submitLabel="Save"
                      autoFocus
                    />
                  </div>
                ) : (
                  <div className="mt-1">
                    <CommentBody text={comment.body} onSeek={seek} />
                  </div>
                )}
              </>
            )}

            {!comment.deleted && !isEditing ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => void like(comment)}
                  aria-pressed={comment.likedByMe}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-[12px] font-medium transition-colors duration-150 ${
                    comment.likedByMe
                      ? "text-accent"
                      : "text-primary/45 hover:bg-primary/[0.04] hover:text-primary"
                  }`}
                >
                  <Heart className="size-3.5" filled={comment.likedByMe} />
                  {comment.likeCount > 0 ? comment.likeCount : "Like"}
                </button>
                {signedIn ? (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(replyTo === comment.id ? null : comment.id);
                      setReplyDraft("");
                    }}
                    className="inline-flex h-8 items-center rounded-full px-2 text-[12px] font-medium text-primary/45 transition-colors duration-150 hover:bg-primary/[0.04] hover:text-primary"
                  >
                    Reply
                  </button>
                ) : null}
                {comment.mine ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(comment.id);
                      setEditDraft(comment.body);
                    }}
                    className="inline-flex h-8 items-center rounded-full px-2 text-[12px] font-medium text-primary/45 transition-colors duration-150 hover:bg-primary/[0.04] hover:text-primary"
                  >
                    Edit
                  </button>
                ) : null}
                {comment.mine || isAdmin ? (
                  <button
                    type="button"
                    onClick={() => void remove(comment.id)}
                    className="inline-flex h-8 items-center rounded-full px-2 text-[12px] font-medium text-primary/45 transition-colors duration-150 hover:bg-primary/[0.04] hover:text-primary"
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            ) : null}

            {replyTo === comment.id ? (
              <div className="mt-3 flex">
                <Composer
                  value={replyDraft}
                  onChange={setReplyDraft}
                  onSubmit={() => void post(comment.id, replyDraft)}
                  onCancel={() => setReplyTo(null)}
                  busy={busy}
                  placeholder={`Reply to ${comment.authorName || "this comment"}`}
                  submitLabel="Reply"
                  autoFocus
                />
              </div>
            ) : null}

            {replies.length > 0 ? (
              <ul>{replies.map((reply) => renderThread(reply, depth + 1))}</ul>
            ) : null}
          </div>
        </div>
      </li>
    );
  }

  return (
    <section className={`mx-auto max-w-3xl ${playerSize === "theater" ? "mt-6" : "mt-10"}`}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-[15px] font-medium tracking-tight text-primary">
          {visibleCount} {visibleCount === 1 ? "comment" : "comments"}
        </h2>
        {roots.length > 1 ? (
          <div className="ms-auto flex items-center gap-1">
            {(["top", "new"] as Sort[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={sort === option}
                onClick={() => setSort(option)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors duration-150 ${
                  sort === option ? "text-primary" : "text-primary/40 hover:text-primary"
                }`}
              >
                {sort === option ? <Check className="size-3" /> : null}
                {option === "top" ? "Top" : "Newest"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <p className="mt-1 text-[12px] text-primary/35">
        Write a time like 1:24 and it turns into a link that jumps the video there.
      </p>

      {signedIn ? (
        <div className="mt-5 flex gap-3">
          <Composer
            value={draft}
            onChange={setDraft}
            onSubmit={() => void post(null, draft)}
            busy={busy}
            placeholder="Ask a question, or drop a timestamp"
            submitLabel="Comment"
          />
        </div>
      ) : null}

      {error ? <p className="mt-3 text-[13px] text-error">{error}</p> : null}

      {roots.length === 0 ? (
        <p className="mt-6 text-[13px] text-primary/35">No comments yet. Start the thread.</p>
      ) : (
        <ul className="mt-2">{roots.map((comment) => renderThread(comment, 0))}</ul>
      )}
    </section>
  );
}
