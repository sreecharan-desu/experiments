"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Crown, Eye, Radio, Swords, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { Container, PageHeader } from "@/components/PageShell";
import { SignInCta } from "@/components/SignInCta";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { UserAvatar } from "@/components/UserAvatar";
import { EntityCrest } from "@/components/teams/EntityCrest";
import { PlayerLink } from "@/components/PlayerLink";
import type { Team, TeamMemberPublic, TeamRole } from "@/server/types/Team";
import type { TeamLiveGame, TeamPlayRequest } from "@/server/types/TeamPlayRequest";
import { CreateTeamDialog } from "./CreateTeamDialog";
import { JoinTeamDialog } from "./JoinTeamDialog";
import { cn } from "@/lib/cn";
import { toast } from "sonner";

type Membership = {
  team: Team;
  role: TeamRole;
  members: TeamMemberPublic[];
  memberCount: number;
  pending?: boolean;
  pendingCount?: number;
};

function looksLikeFen(text: string) {
  const t = text.trim();
  if (t.length < 15) return false;
  return /^[1-8pnbrqkPNBRQK\/]+\s+[wb]\s/i.test(t) || /^[1-8rnbqkpRNBQKP\/]{10,}/.test(t);
}

function teamBlurb(description?: string | null) {
  const raw = description?.trim() ?? "";
  if (!raw || looksLikeFen(raw)) return null;
  return raw;
}

function playTimeLabel(tc: TeamPlayRequest["timeControl"] | TeamLiveGame["timeControl"]) {
  if ("initialMs" in tc) {
    const mins = Math.round(tc.initialMs / 60_000);
    const inc = Math.round(tc.incrementMs / 1000);
    return inc ? `${mins}|${inc}` : `${mins} min`;
  }
  const mins = Math.round(tc.initial / 60_000);
  const inc = Math.round(tc.increment / 1000);
  return inc ? `${mins}|${inc}` : `${mins} min`;
}

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";

async function waitForLiveServer(ms = 2500) {
  const started = Date.now();
  while (Date.now() - started < ms) {
    try {
      const res = await fetch(`${WS_URL.replace(/\/$/, "")}/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(600),
      });
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}

/** Small count chip used in every section header so the page reads consistently. */
function CountChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-pill bg-canvas px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-muted">
      {children}
    </span>
  );
}

export default function TeamsPage() {
  const { user, loading: authLoading } = useAuth();
  const [teams, setTeams] = useState<Membership[]>([]);
  const [canCreate, setCanCreate] = useState(false);
  const [liveGames, setLiveGames] = useState<TeamLiveGame[]>([]);
  const [incoming, setIncoming] = useState<TeamPlayRequest[]>([]);
  const [outgoing, setOutgoing] = useState<TeamPlayRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const teamNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of teams) map.set(row.team.teamId, row.team.name);
    return map;
  }, [teams]);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [teamsData, live, inbox] = await Promise.all([
        apiFetch<{ teams: Membership[]; canCreate: boolean }>("/api/teams"),
        apiFetch<{ games: TeamLiveGame[] }>("/api/me/live-games").catch(() => ({ games: [] })),
        apiFetch<{ incoming: TeamPlayRequest[]; outgoing: TeamPlayRequest[] }>(
          "/api/me/play-inbox",
        ).catch(() => ({ incoming: [], outgoing: [] })),
      ]);
      setTeams(teamsData.teams ?? []);
      setCanCreate(Boolean(teamsData.canCreate));
      setLiveGames(live.games ?? []);
      setIncoming(inbox.incoming ?? []);
      setOutgoing(inbox.outgoing ?? []);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Could not load your teams."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void load();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, load]);

  useEffect(() => {
    if (!user) return;
    const id = window.setInterval(() => void load(), 10_000);
    const onVis = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [user, load]);

  const primary = useMemo(() => teams.find((t) => !t.pending) ?? teams[0] ?? null, [teams]);
  const playHref = primary && !primary.pending ? `/teams/${primary.team.teamId}` : undefined;

  const accept = async (req: TeamPlayRequest) => {
    setBusyId(req.requestId);
    try {
      const result = await apiFetch<{ gameId: string }>(
        `/api/teams/${req.teamId}/play-requests/${req.requestId}/accept`,
        { method: "POST" },
      );
      toast.success("Game ready — opening board");
      await waitForLiveServer();
      window.location.href = `/play/live/${result.gameId}`;
    } catch (err) {
      toast.error("Could not accept", { description: errorMessage(err) });
    } finally {
      setBusyId("");
    }
  };

  const decline = async (req: TeamPlayRequest) => {
    setBusyId(req.requestId);
    try {
      await apiFetch(`/api/teams/${req.teamId}/play-requests/${req.requestId}/decline`, {
        method: "POST",
      });
      toast.message("Challenge declined");
      await load();
    } catch (err) {
      toast.error("Could not decline", { description: errorMessage(err) });
    } finally {
      setBusyId("");
    }
  };

  const cancel = async (req: TeamPlayRequest) => {
    setBusyId(req.requestId);
    try {
      await apiFetch(`/api/teams/${req.teamId}/play-requests/${req.requestId}`, {
        method: "DELETE",
      });
      toast.message("Challenge cancelled");
      await load();
    } catch (err) {
      toast.error("Could not cancel", { description: errorMessage(err) });
    } finally {
      setBusyId("");
    }
  };

  if (!authLoading && !user) {
    return (
      <Container size="md" className="py-10">
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Sign in to open Teams"
          description="Private clubs, live boards, and challenges."
          action={<SignInCta next="/teams" />}
        />
      </Container>
    );
  }

  const requestCount = incoming.length + outgoing.length;

  return (
    <Container size="lg" className="pb-12">
      <PageHeader
        eyebrow="Clubs"
        title="Teams"
        description="Your clubs, live boards, and open challenges in one place."
        action={
          <div className="flex flex-wrap gap-2">
            <JoinTeamDialog onJoined={load} />
            {canCreate ? <CreateTeamDialog onCreated={load} /> : null}
          </div>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-card" mark />
          <Skeleton className="h-40 rounded-card" mark />
        </div>
      ) : error ? (
        <EmptyState title="Could not load teams" description={error} />
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {requestCount > 0 ? (
            <Card>
              <CardHeader
                title="Challenges"
                eyebrow="Waiting on you"
                action={<CountChip>{requestCount}</CountChip>}
              />
              <ul className="divide-y divide-ink/10">
                {incoming.map((r) => (
                  <li
                    key={r.requestId}
                    className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        <PlayerLink username={r.fromUsername} className="font-bold" />
                        {r.kind === "open" ? " · open board" : " challenged you"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {teamNameById.get(r.teamId) || "Team"} · {playTimeLabel(r.timeControl)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {r.kind === "direct" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === r.requestId}
                          onClick={() => void decline(r)}
                        >
                          Decline
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        disabled={busyId === r.requestId}
                        onClick={() => void accept(r)}
                      >
                        Accept
                      </Button>
                    </div>
                  </li>
                ))}
                {outgoing.map((r) => (
                  <li
                    key={r.requestId}
                    className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        Your {r.kind === "open" ? "open challenge" : "challenge"}
                        {r.toUserId ? " · waiting" : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {teamNameById.get(r.teamId) || "Team"} · {playTimeLabel(r.timeControl)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === r.requestId}
                      onClick={() => void cancel(r)}
                    >
                      Cancel
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card>
            <CardHeader
              title="Ongoing games"
              eyebrow="Live now"
              action={<CountChip>{liveGames.length}</CountChip>}
            />
            {liveGames.length === 0 ? (
              <p className="px-4 py-5 text-sm text-muted sm:px-5">
                No live boards right now.
                {playHref ? (
                  <>
                    {" "}
                    <Link
                      href={playHref}
                      className="font-bold text-ink underline-offset-2 hover:underline"
                    >
                      Start one
                    </Link>
                  </>
                ) : null}
              </p>
            ) : (
              <ul className="divide-y divide-ink/10">
                {liveGames.map((g) => (
                  <li key={g.gameId}>
                    <Link
                      href={`/play/live/${g.gameId}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-canvas/70"
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-control",
                          g.youPlay ? "bg-brand-tint text-ink" : "bg-canvas text-muted",
                        )}
                      >
                        {g.youPlay ? (
                          <Swords className="h-4 w-4" aria-hidden />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">
                          {g.whiteUsername}
                          <span className="mx-1.5 font-medium text-muted">vs</span>
                          {g.blackUsername}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {teamNameById.get(g.teamId) || "Team"} ·{" "}
                          {g.youPlay ? "You play" : "Spectate"} · {g.status} ·{" "}
                          {playTimeLabel(g.timeControl)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-faint" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Your teams"
              eyebrow="Membership"
              action={<CountChip>{teams.length}</CountChip>}
            />
            {teams.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No teams yet"
                  description={
                    canCreate
                      ? "Create a team and share the invite."
                      : "Ask your coach for an invite code."
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-ink/10">
                {teams.map(({ team, role, members, memberCount, pending, pendingCount: reqs }) => {
                  const faces = members.slice(0, 4);
                  const extra = Math.max(0, memberCount - faces.length);
                  const blurb = teamBlurb(team.description);
                  return (
                    <li key={team.teamId}>
                      <Link
                        href={`/teams/${team.teamId}`}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-canvas/70"
                      >
                        <EntityCrest
                          name={team.name}
                          description={team.description}
                          size="sm"
                          className="rounded-control"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-ink">
                              {team.name}
                            </span>
                            {role === "leader" ? (
                              <Badge tone="brand" className="gap-1">
                                <Crown className="h-3 w-3" aria-hidden />
                                Coach
                              </Badge>
                            ) : pending ? (
                              <Badge tone="warning">Pending</Badge>
                            ) : null}
                            {role === "leader" && reqs ? (
                              <Badge tone="info">{reqs} requests</Badge>
                            ) : null}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            Coach{" "}
                            <PlayerLink
                              username={team.leaderUsername}
                              className="font-semibold text-ink/80"
                            />
                            {" · "}
                            {memberCount} members
                            {blurb ? ` · ${blurb}` : ""}
                          </p>
                        </div>
                        <div className="hidden -space-x-1.5 sm:flex">
                          {faces.map((m) => (
                            <UserAvatar
                              key={m.userId}
                              name={m.name || m.username}
                              photoURL={m.photoURL}
                              size="xs"
                              className="h-6 w-6 ring-2 ring-surface"
                            />
                          ))}
                          {extra > 0 ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-tint text-[9px] font-semibold ring-2 ring-surface">
                              +{extra}
                            </span>
                          ) : null}
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-faint" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {liveGames.length === 0 && teams.length > 0 ? (
            <p className="flex items-center gap-1.5 px-1 text-xs text-muted">
              <Radio className="h-3.5 w-3.5 text-brand" aria-hidden />
              Open a team to challenge a teammate or start a tournament.
            </p>
          ) : null}
        </div>
      )}
    </Container>
  );
}
