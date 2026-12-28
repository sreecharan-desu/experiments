"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Radio,
  Swords,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { formatCountdownCompact } from "@/lib/countdown";
import { timeControlLabel } from "@/server/types/Tournament";
import type { Tournament } from "@/server/types/Tournament";
import type { TeamMemberPublic } from "@/server/types/Team";
import type { TeamLiveGame } from "@/server/types/TeamPlayRequest";
import type { TeamDatabaseGame } from "@/server/types/TeamDatabase";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { BoardThumbnail } from "@/components/chess/BoardThumbnail";
import { PlayerLink } from "@/components/PlayerLink";
import { UserAvatar } from "@/components/UserAvatar";
import { FeaturedLiveBoard } from "@/components/tournament/FeaturedLiveBoard";
import { CreateTournamentDialog } from "./CreateTournamentDialog";

const STATUS_TONE = {
  open: "success",
  in_progress: "info",
  completed: "neutral",
  cancelled: "danger",
} as const;

function playTimeLabel(tc: TeamLiveGame["timeControl"] | TeamDatabaseGame["timeControl"]) {
  if (!tc) return "—";
  return timeControlLabel({ initial: tc.initial, increment: tc.increment });
}

function resultLabel(game: TeamDatabaseGame) {
  if (game.result?.result === "white") return "1–0";
  if (game.result?.result === "black") return "0–1";
  if (game.result?.result === "draw") return "½–½";
  return game.status ?? "—";
}

function relativeDay(iso?: string) {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

type Props = {
  teamId: string;
  members: TeamMemberPublic[];
  tournaments: Tournament[];
  isLeader: boolean;
  onlineUserIds?: ReadonlySet<string>;
  now: number;
  onCreatedTournament: () => void;
  /** Switch to Challenge tab from Overview CTAs. */
  onOpenChallenge?: () => void;
};

export function TeamOverviewPanel({
  teamId,
  members,
  tournaments,
  isLeader,
  onlineUserIds,
  now,
  onCreatedTournament,
  onOpenChallenge,
}: Props) {
  const PAGE_SIZE = 9;

  const [liveGames, setLiveGames] = useState<TeamLiveGame[]>([]);
  const [recent, setRecent] = useState<TeamDatabaseGame[]>([]);
  const [recentTotal, setRecentTotal] = useState(0);
  const [recentPage, setRecentPage] = useState(1);
  const [liveError, setLiveError] = useState("");
  const [recentError, setRecentError] = useState("");
  const [loadingLive, setLoadingLive] = useState(true);
  const [loadingRecent, setLoadingRecent] = useState(true);

  const loadLive = useCallback(async () => {
    try {
      const data = await apiFetch<{ games: TeamLiveGame[] }>(`/api/teams/${teamId}/live-games`);
      setLiveGames(data.games ?? []);
      setLiveError("");
    } catch (err) {
      setLiveError(errorMessage(err, "Could not load live games."));
    } finally {
      setLoadingLive(false);
    }
  }, [teamId]);

  const loadRecent = useCallback(async (page = 1) => {
    setLoadingRecent(true);
    try {
      const data = await apiFetch<{ games: TeamDatabaseGame[]; total: number }>(
        `/api/teams/${teamId}/recent-games?limit=${PAGE_SIZE}&page=${page}`,
      );
      setRecent(data.games ?? []);
      setRecentTotal(data.total ?? 0);
      setRecentError("");
    } catch (err) {
      setRecentError(errorMessage(err, "Could not load recent games."));
    } finally {
      setLoadingRecent(false);
    }
  }, [teamId]);

  useEffect(() => {
    void loadLive();
    void loadRecent(1);
    const id = window.setInterval(() => {
      void loadLive();
    }, 12_000);
    return () => window.clearInterval(id);
  }, [loadLive, loadRecent]);

  const goToPage = useCallback(
    (next: number) => {
      setRecentPage(next);
      void loadRecent(next);
    },
    [loadRecent],
  );

  const totalPages = Math.max(1, Math.ceil(recentTotal / PAGE_SIZE));

  const onlineMembers = useMemo(
    () => members.filter((m) => onlineUserIds?.has(m.userId)),
    [members, onlineUserIds],
  );
  const offlineSample = useMemo(
    () => members.filter((m) => !onlineUserIds?.has(m.userId)).slice(0, 8),
    [members, onlineUserIds],
  );

  const activeTournaments = useMemo(
    () =>
      tournaments.filter((t) => t.status === "open" || t.status === "in_progress"),
    [tournaments],
  );
  const featuredTournaments = useMemo(() => {
    const ranked = [...tournaments].sort((a, b) => {
      const rank = (s: Tournament["status"]) =>
        s === "in_progress" ? 0 : s === "open" ? 1 : s === "completed" ? 2 : 3;
      return rank(a.status) - rank(b.status) || +new Date(a.startsAt) - +new Date(b.startsAt);
    });
    return ranked.slice(0, 5);
  }, [tournaments]);

  const stats = [
    {
      label: "Live games",
      value: loadingLive ? "…" : String(liveGames.length),
      hint: liveGames.length ? "Boards in play" : "Quiet lobby",
      icon: Radio,
    },
    {
      label: "Online",
      value: String(onlineMembers.length),
      hint: `${members.length} on roster`,
      icon: Users,
    },
    {
      label: "Tournaments",
      value: String(activeTournaments.length),
      hint: activeTournaments.length ? "Open or running" : "None active",
      icon: Trophy,
    },
  ] as const;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Main column */}
        <div className="min-w-0 space-y-4">
          {/* Stats */}
          <section className="grid grid-cols-3 gap-3">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.label} className="px-3 py-3 sm:px-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {s.label}
                    </p>
                    <Icon className="h-3.5 w-3.5 text-brand" aria-hidden />
                  </div>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
                    {s.value}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted">{s.hint}</p>
                </Card>
              );
            })}
          </section>

          {/* Challenge CTA strip */}
          <Card
            elevation="brand"
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Swords className="h-4 w-4 text-brand" aria-hidden />
                Ready to play?
              </p>
              <p className="text-xs text-muted">
                Open Challenge for the board, open boards, and friend challenges.
              </p>
            </div>
            <Button size="sm" className="shrink-0" onClick={onOpenChallenge}>
              Challenge
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </Card>

          {/* Tournaments */}
          <Card>
            <CardHeader
              title="Tournaments"
              eyebrow="Swiss events"
              action={
                isLeader ? (
                  <CreateTournamentDialog teamId={teamId} onCreated={onCreatedTournament} />
                ) : null
              }
            />
            {featuredTournaments.length === 0 ? (
              <div className="px-4 py-5 text-sm text-muted">
                {isLeader
                  ? "No events yet. Create a Swiss and the hub lights up here."
                  : "No events yet. Your coach will schedule one soon."}
              </div>
            ) : (
              <ul className="divide-y divide-ink/10">
                {featuredTournaments.map((t) => {
                  const opensIn = new Date(t.startsAt).getTime() - now;
                  const showCountdown =
                    t.status !== "cancelled" && t.status !== "completed" && opensIn > 0;
                  return (
                    <li key={t.tournamentId}>
                      <Link
                        href={`/tournaments/${t.tournamentId}`}
                        className="group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas/70"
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
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>


          {/* Recent history — tile grid */}
          <Card>
            <CardHeader
              title="Recent games"
              eyebrow="History"
              action={
                recentTotal > 0 ? (
                  <span className="text-xs text-muted tabular-nums">
                    {recentTotal} game{recentTotal !== 1 ? "s" : ""}
                  </span>
                ) : null
              }
            />
            {recentError ? (
              <p className="px-4 py-4 text-sm text-danger">{recentError}</p>
            ) : loadingRecent ? (
              <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
                {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <div key={i} className="aspect-[3/4] animate-pulse rounded-card bg-ink/6" />
                ))}
              </div>
            ) : recent.length === 0 ? (
              <p className="px-4 py-5 text-sm text-muted">Finished team games will land here.</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
                  {recent.map((g) => {
                    const fen = g.fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
                    const result = resultLabel(g);
                    const whiteName = g.white?.name ?? "White";
                    const blackName = g.black?.name ?? "Black";
                    return (
                      <Link
                        key={g.gameId}
                        href={`/play/live/${g.gameId}`}
                        className="group flex flex-col overflow-hidden rounded-card border border-ink/10 bg-canvas transition-shadow hover:border-brand/30 hover:shadow-md"
                      >
                        {/* Board */}
                        <div className="relative aspect-square w-full overflow-hidden bg-ink/5">
                          <BoardThumbnail
                            fen={fen}
                            className="h-full w-full rounded-none border-0 shadow-none"
                            label={`${whiteName} vs ${blackName}`}
                          />
                        </div>

                        {/* Info */}
                        <div className="flex flex-1 flex-col gap-1 px-2.5 py-2">
                          {/* Result badge */}
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-bold tabular-nums text-ink">
                              {result}
                            </span>
                            <span className="text-[10px] text-muted">
                              {relativeDay(g.createdAt)}
                            </span>
                          </div>

                          {/* Players */}
                          <p className="truncate text-xs font-semibold text-ink leading-snug">
                            {whiteName}
                          </p>
                          <p className="truncate text-xs text-muted leading-snug">
                            vs {blackName}
                          </p>

                          {/* Meta */}
                          <p className="mt-auto pt-1 text-[10px] text-muted">
                            {playTimeLabel(g.timeControl)}
                            {g.moves != null ? ` · ${g.moves}m` : ""}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 ? (
                  <div className="flex items-center justify-between border-t border-ink/10 px-4 py-3">
                    <button
                      className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-ink/6 hover:text-ink disabled:pointer-events-none disabled:opacity-40"
                      onClick={() => goToPage(recentPage - 1)}
                      disabled={recentPage <= 1}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                      Prev
                    </button>
                    <span className="text-xs tabular-nums text-muted">
                      Page {recentPage} of {totalPages}
                    </span>
                    <button
                      className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-ink/6 hover:text-ink disabled:pointer-events-none disabled:opacity-40"
                      onClick={() => goToPage(recentPage + 1)}
                      disabled={recentPage >= totalPages}
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </Card>
        </div>

        {/* Right rail — live board + online members */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-[calc(var(--nav-h)+0.75rem)] lg:self-start">
          {/* Featured live board */}
          {liveGames.length > 0 ? (
            <FeaturedLiveBoard games={liveGames} />
          ) : loadingLive ? null : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-ink/10 bg-canvas px-4 py-4">
              <div className="flex items-center gap-2 text-sm text-muted">
                <Radio className="h-4 w-4 text-faint" aria-hidden />
                No live boards right now.
              </div>
              <Button size="sm" variant="outline" onClick={onOpenChallenge}>
                Start one
              </Button>
            </div>
          )}

          <Card>
            <CardHeader
              title="Online"
              eyebrow="Roster"
              action={
                <span className="font-mono text-[11px] tabular-nums text-muted">
                  {onlineMembers.length}/{members.length}
                </span>
              }
            />
            {onlineMembers.length === 0 ? (
              <p className="px-3.5 py-4 text-xs text-muted">
                Nobody else is online in this team right now.
              </p>
            ) : (
              <ul className="max-h-[18rem] divide-y divide-ink/10 overflow-y-auto">
                {onlineMembers.map((m) => (
                  <li key={m.userId} className="flex items-center gap-2.5 px-3 py-2">
                    <div className="relative shrink-0">
                      <UserAvatar name={m.username} photoURL={m.photoURL} size="sm" />
                      <span
                        className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-success"
                        title="Online"
                        aria-label="Online"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <PlayerLink
                        username={m.username}
                        className="block truncate text-sm font-bold text-ink"
                      />
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-success">
                        Online
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {offlineSample.length ? (
              <div className="border-t border-ink/10 px-3.5 py-2.5">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Also on the roster
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {offlineSample.map((m) => (
                    <span
                      key={m.userId}
                      className="inline-flex items-center gap-1 rounded-pill border border-ink/10 bg-canvas px-2 py-0.5 text-[11px] text-muted"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-muted" aria-hidden />
                      {m.username}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        </aside>
    </div>
  );
}
