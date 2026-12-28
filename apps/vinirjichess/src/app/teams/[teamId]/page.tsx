"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  CalendarDays,
  Clock,
  Crown,
  Database,
  LayoutDashboard,
  Swords,
  Timer,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { Container } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { EntityCrest } from "@/components/teams/EntityCrest";
import { timeControlLabel } from "@/server/types/Tournament";
import { formatCountdownCompact } from "@/lib/countdown";
import type { Tournament } from "@/server/types/Tournament";
import type { Team, TeamMemberPublic } from "@/server/types/Team";
import { PlayerLink } from "@/components/PlayerLink";
import { CreateTournamentDialog } from "./CreateTournamentDialog";
import { InviteLinkCard } from "./InviteLinkCard";
import { TeamDatabasePanel } from "./TeamDatabasePanel";
import { TeamOverviewPanel } from "./TeamOverviewPanel";
import { TeamPlaySection } from "./TeamPlaySection";
import { TeamRosterPanel } from "./TeamRosterPanel";
import { useTeamRealtime } from "@/hooks/useTeamRealtime";
import { cn } from "@/lib/cn";

type Payload = {
  team: Team;
  members: TeamMemberPublic[];
  pendingMembers?: TeamMemberPublic[];
  tournaments: Tournament[];
  isLeader: boolean;
  pending?: boolean;
};

const STATUS_TONE = {
  open: "success",
  in_progress: "info",
  completed: "neutral",
  cancelled: "danger",
} as const;

function Breadcrumb({ name }: { name: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 pt-4 text-xs text-muted">
      <Link href="/teams" className="font-bold transition-colors hover:text-ink">
        Teams
      </Link>
      <ChevronRight className="h-3.5 w-3.5 text-faint" aria-hidden />
      <span className="truncate font-bold text-ink">{name}</span>
    </nav>
  );
}

export default function TeamDetailPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { user, profile } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const focusChallengeId = searchParams.get("challenge") ?? undefined;
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [tab, setTab] = useState(focusChallengeId ? "challenge" : "overview");

  const load = useCallback(
    async (silent = false) => {
      if (!user || !teamId) return;
      try {
        if (!silent) setLoading(true);
        setData(await apiFetch<Payload>(`/api/teams/${teamId}`));
        setError("");
      } catch (err) {
        if (!silent) setError(errorMessage(err, "Could not load this team."));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user, teamId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // When arriving via a push-notification deep-link (?challenge=...), open the challenge tab.
  useEffect(() => {
    if (focusChallengeId && !loading && data) {
      setTab("challenge");
    }
  }, [focusChallengeId, loading, data]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const memberIds = (data?.members ?? []).map((m) => m.userId);
  const { onlineUserIds } = useTeamRealtime(
    teamId,
    Boolean(user && profile && data && !data.pending && !loading && !error),
    (kind) => {
      if (kind === "roster" || kind === "team" || kind === "play") {
        void load(true);
      }
    },
    { watchUserIds: memberIds },
  );

  const removeMember = async (
    userId: string,
    username: string,
    kind: "member" | "request" = "member",
  ) => {
    const leaving = userId === profile?.uid;
    const question = leaving
      ? kind === "request"
        ? "Cancel your join request?"
        : "Leave this team?"
      : kind === "request"
        ? `Decline ${username}'s join request?`
        : `Remove ${username} from the team?`;
    if (!window.confirm(question)) return;

    setBusy(true);
    try {
      await apiFetch(`/api/teams/${teamId}/members/${userId}`, { method: "DELETE" });
      toast.success(
        leaving
          ? kind === "request"
            ? "Join request cancelled"
            : "You left the team"
          : kind === "request"
            ? `${username} declined`
            : `${username} removed`,
      );
      if (leaving) window.location.href = "/teams";
      else await load();
    } catch (err) {
      toast.error("Could not update the team", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const approveMember = async (userId: string, username: string) => {
    setBusy(true);
    try {
      await apiFetch(`/api/teams/${teamId}/members/${userId}/approve`, { method: "POST" });
      toast.success(`${username} is now on the team`);
      await load();
    } catch (err) {
      toast.error("Could not approve", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const deleteTournament = async (tournament: Tournament) => {
    if (
      !window.confirm(
        `Delete “${tournament.name}”? Pairings and boards for this event will be removed.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/api/tournaments/${tournament.tournamentId}`, { method: "DELETE" });
      toast.success("Tournament deleted");
      await load();
    } catch (err) {
      toast.error("Could not delete the tournament", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const deleteTeam = async () => {
    if (
      !window.confirm(
        `Delete “${data?.team.name}”? This removes the team, everyone on it, and all its tournaments.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/api/teams/${teamId}`, { method: "DELETE" });
      toast.success("Team deleted");
      router.replace("/teams");
    } catch (err) {
      toast.error("Could not delete the team", { description: errorMessage(err) });
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Container size="lg" className="py-6">
        <Skeleton className="h-28 rounded-card" mark />
        <Skeleton className="mt-4 h-10 w-full max-w-md rounded-pill" />
        <Skeleton className="mt-4 h-72 rounded-card" mark />
      </Container>
    );
  }

  if (error || !data) {
    return (
      <Container size="md" className="py-10">
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Team unavailable"
          description={error || "You may not be a member of this team."}
        />
      </Container>
    );
  }

  const { team, members, tournaments, isLeader } = data;
  const pendingMembers = data.pendingMembers ?? [];

  if (data.pending) {
    return (
      <Container size="md" className="pb-12">
        <Breadcrumb name={team.name} />
        <div className="py-6">
          <EmptyState
            icon={<Clock className="h-5 w-5" />}
            title="Waiting for your coach"
            description="Your join request is in. Once they approve you, you can see the roster and enter tournaments."
            action={
              profile ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => removeMember(profile.uid, profile.username, "request")}
                >
                  Cancel request
                </Button>
              ) : undefined
            }
          />
        </div>
      </Container>
    );
  }

  const tabs = [
    { value: "overview", label: "Overview", icon: LayoutDashboard },
    { value: "challenge", label: "Challenge", icon: Swords },
    {
      value: "tournaments",
      label: "Tournaments",
      icon: Trophy,
      count: tournaments.length || undefined,
    },
    {
      value: "roster",
      label: "Roster",
      icon: Users,
      count: members.length,
      alert: pendingMembers.length > 0,
    },
    ...(isLeader ? [{ value: "database", label: "Database", icon: Database }] : []),
  ];

  return (
    <Container size="lg" className="pb-12">
      <Breadcrumb name={team.name} />

      <header className="flex flex-wrap items-start justify-between gap-4 py-5 sm:py-6">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <EntityCrest name={team.name} description={team.description} size="lg" />
          <div className="min-w-0">
            <p className="text-eyebrow">Team</p>
            <h1 className="mt-1 truncate text-display text-2xl sm:text-3xl">{team.name}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5 text-brand" aria-hidden />
                Coach{" "}
                <PlayerLink username={team.leaderUsername} className="font-semibold text-ink" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-brand" aria-hidden />
                <span className="font-mono tabular-nums text-ink">{members.length}</span> members
              </span>
              {tournaments.length ? (
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-brand" aria-hidden />
                  <span className="font-mono tabular-nums text-ink">{tournaments.length}</span>{" "}
                  events
                </span>
              ) : null}
            </p>
          </div>
        </div>
        {isLeader ? (
          <div className="flex flex-wrap items-center gap-2">
            {team.inviteCode ? (
              <InviteLinkCard
                teamId={team.teamId}
                inviteCode={team.inviteCode}
                onRotated={(inviteCode) =>
                  setData((prev) => (prev ? { ...prev, team: { ...prev.team, inviteCode } } : prev))
                }
              />
            ) : null}
            <CreateTournamentDialog teamId={team.teamId} onCreated={load} />
          </div>
        ) : null}
      </header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex w-full justify-start gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map(({ value, label, icon: Icon, ...rest }) => {
            const count = "count" in rest ? rest.count : undefined;
            const alert = "alert" in rest ? rest.alert : false;
            return (
              <TabsTrigger
                key={value}
                value={value}
                className="inline-flex shrink-0 items-center gap-1.5 px-3"
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
                {count ? (
                  <span className="font-mono text-[10px] tabular-nums opacity-70">{count}</span>
                ) : null}
                {alert ? <span className="h-1.5 w-1.5 rounded-full bg-info" aria-hidden /> : null}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="overview" className="outline-none">
          <TeamOverviewPanel
            teamId={team.teamId}
            members={members}
            tournaments={tournaments}
            isLeader={isLeader}
            onlineUserIds={onlineUserIds}
            now={now}
            onCreatedTournament={load}
            onOpenChallenge={() => setTab("challenge")}
          />
        </TabsContent>

        <TabsContent value="challenge" className="outline-none">
          {profile ? (
            <TeamPlaySection
              teamId={team.teamId}
              members={members}
              myUserId={profile.uid}
              onlineUserIds={onlineUserIds}
              focusChallengeId={focusChallengeId}
            />
          ) : null}
        </TabsContent>

        <TabsContent value="tournaments" className="outline-none">
          <Card>
            <CardHeader
              title="Tournaments"
              eyebrow="Swiss events"
              action={
                isLeader && tournaments.length ? (
                  <CreateTournamentDialog teamId={team.teamId} onCreated={load} />
                ) : null
              }
            />
            {tournaments.length === 0 ? (
              <div className="flex flex-col items-start gap-3 px-4 py-6 sm:px-5">
                <p className="text-sm text-muted">
                  {isLeader
                    ? "No events yet. Create a Swiss and members can join when registration opens."
                    : "No events yet. Your coach will schedule one soon."}
                </p>
                {isLeader ? (
                  <CreateTournamentDialog teamId={team.teamId} onCreated={load} />
                ) : null}
              </div>
            ) : (
              <ul className="divide-y divide-ink/10">
                {tournaments.map((t) => {
                  const opensIn = new Date(t.startsAt).getTime() - now;
                  const showCountdown =
                    t.status !== "cancelled" && t.status !== "completed" && opensIn > 0;
                  return (
                    <li key={t.tournamentId} className="flex items-stretch">
                      <Link
                        href={`/tournaments/${t.tournamentId}`}
                        className="group flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas/70 sm:px-5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-ink">{t.name}</span>
                            <Badge tone={STATUS_TONE[t.status]}>
                              {t.status.replace("_", " ")}
                            </Badge>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden />
                              {showCountdown
                                ? `Opens in ${formatCountdownCompact(opensIn)}`
                                : new Date(t.startsAt).toLocaleString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "numeric",
                                    minute: "2-digit",
                                  })}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Timer className="h-3.5 w-3.5 text-brand" aria-hidden />
                              {timeControlLabel(t.timeControl)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Trophy className="h-3.5 w-3.5 text-brand" aria-hidden />
                              Swiss · {t.totalRounds} rounds
                            </span>
                          </div>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                          aria-hidden
                        />
                      </Link>
                      {isLeader ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          className="my-2 mr-2 self-center"
                          aria-label={`Delete ${t.name}`}
                          onClick={() => void deleteTournament(t)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="roster" className="outline-none">
          <TeamRosterPanel
            members={members}
            pendingMembers={pendingMembers}
            viewerId={profile?.uid}
            isLeader={isLeader}
            busy={busy}
            onlineUserIds={onlineUserIds}
            onApprove={approveMember}
            onRemove={removeMember}
            onDeleteTeam={() => void deleteTeam()}
          />
        </TabsContent>

        {isLeader ? (
          <TabsContent value="database" className={cn("outline-none")}>
            <TeamDatabasePanel teamId={team.teamId} teamName={team.name} />
          </TabsContent>
        ) : null}
      </Tabs>
    </Container>
  );
}
