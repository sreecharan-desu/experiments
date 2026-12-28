"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Crown, Search, Trash2, UserCheck, UserMinus, UserX } from "lucide-react";
import type { TeamMemberPublic } from "@/server/types/Team";
import { UserAvatar } from "@/components/UserAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/cn";

export function TeamRosterPanel({
  members,
  pendingMembers,
  viewerId,
  isLeader,
  busy,
  onlineUserIds,
  onApprove,
  onRemove,
  onDeleteTeam,
}: {
  members: TeamMemberPublic[];
  pendingMembers: TeamMemberPublic[];
  viewerId?: string;
  isLeader: boolean;
  busy: boolean;
  onlineUserIds?: ReadonlySet<string>;
  onApprove: (userId: string, username: string) => void;
  onRemove: (userId: string, username: string, kind?: "member" | "request") => void;
  onDeleteTeam: () => void;
}) {
  const [query, setQuery] = useState("");
  const [dangerOpen, setDangerOpen] = useState(false);

  const players = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? members.filter(
          (m) =>
            m.username.toLowerCase().includes(q) ||
            m.name.toLowerCase().includes(q) ||
            `@${m.username}`.toLowerCase().includes(q),
        )
      : members.slice();
    return filtered.sort((a, b) => {
      if (a.role === "leader" && b.role !== "leader") return -1;
      if (b.role === "leader" && a.role !== "leader") return 1;
      const diff = b.ratings.rapid - a.ratings.rapid;
      if (diff !== 0) return diff;
      return a.username.localeCompare(b.username);
    });
  }, [members, query]);

  return (
    <div className="space-y-4">
      {isLeader && pendingMembers.length > 0 ? (
        <Card className="border-info/25 bg-info-tint/30">
          <CardHeader
            title="Join requests"
            eyebrow="Needs your approval"
            className="border-info/20"
            action={
              <span className="rounded-pill bg-surface px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-muted">
                {pendingMembers.length}
              </span>
            }
          />
          <ul className="divide-y divide-info/15">
            {pendingMembers.map((m) => (
              <li key={m.userId} className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="flex min-w-0 items-center gap-2">
                  <UserAvatar name={m.name || m.username} photoURL={m.photoURL} size="xs" />
                  <PlayerLink username={m.username} name={m.name} className="truncate text-sm font-semibold" />
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <Button
                    size="sm"
                    disabled={busy}
                    aria-label={`Approve ${m.username}`}
                    onClick={() => onApprove(m.userId, m.username)}
                  >
                    <UserCheck className="h-3.5 w-3.5" aria-hidden />
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    aria-label={`Decline ${m.username}`}
                    onClick={() => onRemove(m.userId, m.username, "request")}
                  >
                    <UserX className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="Players"
          eyebrow={`${members.length} on the roster`}
          action={
            <div className="relative min-w-[9rem] max-w-[14rem]">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="h-8 w-full rounded-pill border border-ink/10 bg-canvas py-1 pl-8 pr-3 text-xs text-ink placeholder:text-faint outline-none focus:border-brand/40 focus:ring-2 focus:ring-brand/20"
                aria-label="Search players"
              />
            </div>
          }
        />

        {members.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No members yet" description="Share the invite code to grow the roster." />
          </div>
        ) : players.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No matches" description={`Nothing for “${query.trim()}”.`} />
          </div>
        ) : (
          <ul className="divide-y divide-ink/10">
            {players.map((m) => {
              const isMe = m.userId === viewerId;
              const canRemove = m.role !== "leader" && (isLeader || isMe);
              const online = Boolean(onlineUserIds?.has(m.userId));
              return (
                <li
                  key={m.userId}
                  className={cn(
                    "flex items-center gap-2.5 px-4 py-2 sm:py-2.5",
                    isMe && "bg-brand-tint/60",
                  )}
                >
                  <span className="relative shrink-0">
                    <UserAvatar name={m.name || m.username} photoURL={m.photoURL} size="sm" />
                    <span
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface",
                        online ? "bg-success" : "bg-muted",
                      )}
                      title={online ? "Online" : "Offline"}
                      aria-label={online ? "Online" : "Offline"}
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 items-center gap-1.5 truncate text-sm font-semibold text-ink">
                      <PlayerLink username={m.username} name={m.name} className="truncate font-semibold" />
                      {m.role === "leader" ? (
                        <Crown className="h-3.5 w-3.5 shrink-0 text-brand" aria-label="Coach" />
                      ) : null}
                      {isMe ? (
                        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-brand">
                          you
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-muted">
                      <span className={online ? "font-semibold text-success" : ""}>
                        {online ? "Online" : "Offline"}
                      </span>
                      <span className="text-faint"> · </span>@{m.username}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-ink">
                    {m.ratings.rapid}
                    <span className="ml-1 text-[10px] font-bold uppercase tracking-wide text-muted">
                      rapid
                    </span>
                  </span>
                  {canRemove ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      aria-label={isMe ? "Leave team" : `Remove ${m.username}`}
                      onClick={() => onRemove(m.userId, m.username)}
                    >
                      <UserMinus className="h-3.5 w-3.5" aria-hidden />
                      <span className="hidden sm:inline">{isMe ? "Leave" : "Remove"}</span>
                    </Button>
                  ) : (
                    <span className="w-8 sm:w-[4.5rem]" aria-hidden />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {isLeader ? (
        <Card elevation="flat">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-bold text-muted transition-colors hover:text-ink"
            onClick={() => setDangerOpen((v) => !v)}
            aria-expanded={dangerOpen}
          >
            Danger zone
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", dangerOpen && "rotate-180")}
              aria-hidden
            />
          </button>
          {dangerOpen ? (
            <div className="space-y-2 border-t border-ink/10 px-4 py-3">
              <p className="text-xs text-muted">
                Deletes the team, everyone on it, and all tournaments. Cannot be undone.
              </p>
              <Button variant="danger" size="sm" disabled={busy} onClick={() => void onDeleteTeam()}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Delete team
              </Button>
            </div>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
