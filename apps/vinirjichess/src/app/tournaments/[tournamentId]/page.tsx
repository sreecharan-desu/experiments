"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Eye,
  Flag,
  Timer,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiFetch, errorMessage } from "@/lib/apiClient";
import { JoinTeamDialog } from "@/app/teams/JoinTeamDialog";
import { Container } from "@/components/PageShell";
import { UserAvatar } from "@/components/UserAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { SignInCta } from "@/components/SignInCta";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { canJoinField, joinOpensLabel, timeControlLabel } from "@/server/types/Tournament";
import { PENDING_MEMBER_MESSAGE } from "@/server/types/Team";
import { playerDisplayName } from "@/lib/displayName";
import { EventCountdown } from "@/components/EventCountdown";
import { LiveBoardCard } from "@/components/tournament/LiveBoardCard";
import { EditTournamentDialog } from "./EditTournamentDialog";
import { playTournamentCue } from "@/lib/tournamentSound";
import type {
  Tournament,
  TournamentEntry,
  TournamentPairing,
} from "@/server/types/Tournament";
import type { Standing } from "@/lib/swiss";

type Payload = {
  tournament: Tournament;
  team: { teamId: string; name: string; leaderId: string; memberCount: number };
  players: TournamentEntry[];
  playerMeta: Record<string, { username: string; name?: string; photoURL?: string; isBot?: boolean }>;
  pairings: TournamentPairing[];
  standings: Standing[];
  myEntry: TournamentEntry | null;
  isLeader: boolean;
};

const STATUS_TONE = {
  open: "success",
  in_progress: "info",
  completed: "neutral",
  cancelled: "danger",
} as const;

/** Whole numbers stay whole; halves show as a single decimal. */
function formatPoints(points: number) {
  return Number.isInteger(points) ? String(points) : points.toFixed(1);
}

export default function TournamentDetailPage() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsInvite, setNeedsInvite] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const lastCue = useRef({ round: 0, board: "", primed: false });
  // Track which gameId we've already auto-navigated to this mount so pressing
  // Back returns to the tournament page without instantly bouncing again.
  const autoNavigated = useRef<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!user || !tournamentId) return;
      try {
        if (!silent) setLoading(true);
        const path = silent
          ? `/api/tournaments/${tournamentId}?lite=1`
          : `/api/tournaments/${tournamentId}`;
        const next = await apiFetch<Partial<Payload> & Pick<Payload, "tournament" | "players" | "pairings" | "standings" | "myEntry" | "isLeader">>(
          path,
        );
        setData((prev) => ({
          tournament: next.tournament,
          team: {
            teamId: next.team?.teamId ?? prev?.team.teamId ?? "",
            name: next.team?.name ?? prev?.team.name ?? "",
            leaderId: next.team?.leaderId ?? prev?.team.leaderId ?? "",
            memberCount: next.team?.memberCount ?? prev?.team.memberCount ?? 0,
          },
          players: next.players,
          playerMeta: next.playerMeta ?? prev?.playerMeta ?? {},
          pairings: next.pairings,
          standings: next.standings,
          myEntry: next.myEntry,
          isLeader: next.isLeader,
        }));
        setError("");
        setNeedsInvite(false);
        setPendingApproval(false);
      } catch (err) {
        if (!silent) {
          const message = errorMessage(err, "Could not load this tournament.");
          const waiting =
            err instanceof ApiError &&
            err.status === 403 &&
            message === PENDING_MEMBER_MESSAGE;
          setPendingApproval(waiting);
          setNeedsInvite(err instanceof ApiError && err.status === 403 && !waiting);
          setError(message);
          setData(null);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user, tournamentId],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      const next = `/tournaments/${tournamentId}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    if (!profile) return;
    void load();
  }, [authLoading, user, profile, tournamentId, router, load]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);


  useEffect(() => {
    if (!data) return;
    const { currentRound, status } = data.tournament;
    const board = data.pairings.find(
      (p) =>
        !p.bye &&
        !p.result &&
        p.gameId &&
        (p.whiteUserId === profile?.uid || p.blackUserId === profile?.uid),
    );

    const remember = (key: string) => {
      try {
        if (sessionStorage.getItem(key)) return false;
        sessionStorage.setItem(key, "1");
        return true;
      } catch {
        return true;
      }
    };

    if (!lastCue.current.primed) {
      lastCue.current = { round: currentRound, board: board?.gameId ?? "", primed: true };
      if (status === "in_progress" && currentRound > 0 && board?.gameId) {
        if (remember(`vinirji.cue.round.${tournamentId}.${currentRound}`)) {
          playTournamentCue("round");
        }
        if (remember(`vinirji.cue.board.${board.gameId}`)) {
          window.setTimeout(() => playTournamentCue("board"), 700);
        }
        // Always go straight to the board on page load/mount when a game is live.
        if (autoNavigated.current !== board.gameId) {
          autoNavigated.current = board.gameId;
          router.push(`/play/live/${board.gameId}`);
        }
      }
      return;
    }
    if (currentRound > lastCue.current.round && currentRound > 0) {
      playTournamentCue(currentRound === 1 ? "round" : "pair");
      remember(`vinirji.cue.round.${tournamentId}.${currentRound}`);
    }
    if (board?.gameId && board.gameId !== lastCue.current.board) {
      playTournamentCue("board");
      remember(`vinirji.cue.board.${board.gameId}`);
    }
    lastCue.current = { round: currentRound, board: board?.gameId ?? "", primed: true };

    // Auto-enter the board whenever a live game appears (e.g. new round paired).
    // Deduped per mount via ref — pressing Back returns to the tournament page
    // without bouncing back, but a new gameId (next round) triggers again.
    if (board?.gameId && status === "in_progress" && autoNavigated.current !== board.gameId) {
      autoNavigated.current = board.gameId;
      router.push(`/play/live/${board.gameId}`);
    }
  }, [data, profile?.uid, tournamentId, router]);

  // Refresh standings and live boards while games are in progress.
  useEffect(() => {
    if (!data) return;
    const { status, nextRoundAt } = data.tournament;
    if (status === "completed" || status === "cancelled") return;

    const liveGames = data.pairings.some((p) => !p.bye && !p.result);
    const waiting = Boolean(nextRoundAt);
    const ms = liveGames ? 8_000 : waiting ? 8_000 : 12_000;
    const id = setInterval(() => void load(true), ms);
    return () => clearInterval(id);
  }, [data, load]);

  const act = async (body: object, success: string, failure: string) => {
    setBusy(true);
    try {
      await apiFetch(`/api/tournaments/${tournamentId}/rounds`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      toast.success(success);
      await load();
    } catch (err) {
      toast.error(failure, { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    setBusy(true);
    try {
      await apiFetch(`/api/tournaments/${tournamentId}/join`, { method: "POST" });
      toast.success("You're in", {
        description: "You sit the next round. Missed rounds stay blank on the sheet.",
      });
      await load();
    } catch (err) {
      toast.error("Could not join", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    setBusy(true);
    try {
      await apiFetch(`/api/tournaments/${tournamentId}/join`, { method: "DELETE" });
      toast.success("Withdrawn from tournament");
      await load();
    } catch (err) {
      toast.error("Could not withdraw", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const enrollTeam = async () => {
    setBusy(true);
    try {
      const result = await apiFetch<{ added: number; joined: number; skippedFull: number }>(
        `/api/tournaments/${tournamentId}/enroll`,
        { method: "POST" },
      );
      if (result.added === 0) {
        toast.message("Everyone on the team who can play is already on the field.");
      } else {
        toast.success(
          result.added === 1 ? "Added 1 team member" : `Added ${result.added} team members`,
          result.skippedFull
            ? { description: `${result.skippedFull} left off — raise the player limit to fit them.` }
            : undefined,
        );
      }
      await load();
    } catch (err) {
      toast.error("Could not add the team", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const deleteTournament = async () => {
    if (
      !window.confirm(
        `Delete “${data?.tournament.name}”? Pairings and boards for this event will be removed.`,
      )
    ) {
      return;
    }
    const teamId = data?.team.teamId;
    setBusy(true);
    try {
      await apiFetch(`/api/tournaments/${tournamentId}`, { method: "DELETE" });
      toast.success("Tournament deleted");
      router.replace(teamId ? `/teams/${teamId}` : "/teams");
    } catch (err) {
      toast.error("Could not delete the tournament", { description: errorMessage(err) });
      setBusy(false);
    }
  };

  const rounds = useMemo(() => {
    if (!data) return [];
    const byRound = new Map<number, TournamentPairing[]>();
    for (const p of data.pairings) {
      const list = byRound.get(p.round) ?? [];
      list.push(p);
      byRound.set(p.round, list);
    }
    return [...byRound.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([round, pairings]) => ({
        round,
        pairings: pairings.sort((a, b) => a.boardNumber - b.boardNumber),
      }));
  }, [data]);
  const playerMeta = data?.playerMeta ?? {};

  if (authLoading || !user) {
    return (
      <Container size="md" className="py-8">
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title={authLoading ? "Loading…" : "Sign in to open this tournament"}
          description={
            authLoading
              ? "Checking your session."
              : "You will come back here after logging in."
          }
          action={authLoading ? undefined : <SignInCta />}
        />
      </Container>
    );
  }

  if (!profile) {
    return (
      <Container size="md" className="py-8">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="mt-4 h-40 rounded-card" mark />
      </Container>
    );
  }

  if (loading) {
    return (
      <Container size="md" className="py-8">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="mt-4 h-40 rounded-card" mark />
      </Container>
    );
  }

  if (pendingApproval) {
    return (
      <Container size="md" className="py-8">
        <EmptyState
          icon={<Clock className="h-5 w-5" />}
          title="Waiting for your coach"
          description="Your join request is in. Once they approve you, you can open this tournament and join the field."
          action={
            <Button asChild size="sm" variant="ghost">
              <Link href="/teams">Your teams</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  if (needsInvite) {
    return (
      <Container size="md" className="py-8">
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="You are not part of this tournament"
          description="Ask your coach for an invite code. They will need to approve you before you can join this event."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <JoinTeamDialog onJoined={() => void load()} />
              <Button asChild size="sm" variant="ghost">
                <Link href="/teams">Your teams</Link>
              </Button>
            </div>
          }
        />
      </Container>
    );
  }

  if (error || !data) {
    return (
      <Container size="md" className="py-8">
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="Tournament unavailable"
          description={error || "This event could not be found."}
        />
      </Container>
    );
  }

  const { tournament, team, players, standings, myEntry, isLeader } = data;
  const started = now >= new Date(tournament.startsAt).getTime();
  const joinOpen = canJoinField(tournament);
  const joinOpensAt = joinOpensLabel(tournament);
  const nextDue = tournament.nextRoundAt ? new Date(tournament.nextRoundAt).getTime() : 0;

  const roundsDone = tournament.currentRound;
  const allRoundsPaired = roundsDone >= tournament.totalRounds;
  const currentComplete = data.pairings
    .filter((p) => p.round === roundsDone)
    .every((p) => p.bye || Boolean(p.result));

  // Players who have no pairing in the current round (late joiners waiting for next round).
  const pairedUserIds = new Set(
    data.pairings
      .filter((p) => p.round === roundsDone)
      .flatMap((p) => (p.bye ? [p.whiteUserId] : [p.whiteUserId, p.blackUserId])),
  );
  const unpaired = players.filter(
    (p) => roundsDone > 0 && !pairedUserIds.has(p.userId),
  );

  return (
    <Container size="xl" className="max-w-[1120px] pb-14 pt-2">
      <Link
        href={`/teams/${team.teamId}`}
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        {team.name}
      </Link>

      <header className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-ink/8 pb-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">
            Swiss tournament
          </p>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {tournament.name}
          </h1>
          {tournament.description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-snug text-muted">
              {tournament.description}
            </p>
          ) : null}
          <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <Badge tone={STATUS_TONE[tournament.status]}>
              {tournament.status.replace("_", " ")}
            </Badge>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3 w-3 text-faint" aria-hidden />
              {new Date(tournament.startsAt).toLocaleString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
            <span className="text-faint" aria-hidden>
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <Timer className="h-3 w-3 text-faint" aria-hidden />
              {timeControlLabel(tournament.timeControl)}
            </span>
            <span className="text-faint" aria-hidden>
              ·
            </span>
            <span>
              Round {roundsDone}/{tournament.totalRounds}
            </span>
            <span className="text-faint" aria-hidden>
              ·
            </span>
            <span>
              {players.length}/{data.team.memberCount} joined
              {tournament.maxPlayers ? ` · ${tournament.maxPlayers} seats` : ""}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 pt-1">
          <SoundToggle />
          {myEntry ? (
            <>
              <Badge tone="success">You&rsquo;re in</Badge>
              {tournament.status === "open" && tournament.currentRound === 0 ? (
                <Button variant="outline" size="sm" onClick={withdraw} disabled={busy}>
                  Withdraw
                </Button>
              ) : null}
            </>
          ) : joinOpen ? (
            <Button onClick={join} loading={busy}>
              {tournament.currentRound > 0 ? "Join late" : "Join tournament"}
            </Button>
          ) : null}
        </div>
      </header>

      {!started && tournament.status !== "cancelled" && tournament.status !== "completed" ? (
        <EventCountdown
          endsAt={new Date(tournament.startsAt).getTime()}
          now={now}
          label="Registration and boards open in"
        />
      ) : nextDue > now && currentComplete && !allRoundsPaired ? (
        <EventCountdown endsAt={nextDue} now={now} label="Next round in" />
      ) : null}

      {!started && tournament.status !== "cancelled" && tournament.status !== "completed" ? (
        <Card className="mb-5" elevation="brand">
          <CardBody className="space-y-1 text-sm">
            <p className="font-semibold">Registration is not open yet.</p>
            <p className="text-muted">
              Team members can join the field after {joinOpensAt}. Until then, nobody is
              added to this event — not even when the leader taps Add the team.
            </p>
          </CardBody>
        </Card>
      ) : null}


      {isLeader ? (
        <Card className="mb-5">
          <CardHeader
            eyebrow="Team leader"
            title={
              tournament.status === "completed" || tournament.status === "cancelled"
                ? "This event"
                : "Run the event"
            }
            action={
              <div className="flex flex-wrap gap-2">
                {tournament.status !== "completed" && tournament.status !== "cancelled" ? (
                  <>
                    <EditTournamentDialog tournament={tournament} onSaved={() => void load()} />
                    {joinOpen &&
                    players.length <
                      team.memberCount - (players.some((p) => p.userId === team.leaderId) ? 0 : 1) ? (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => void enrollTeam()}>
                        <UserPlus className="h-3.5 w-3.5" aria-hidden />
                        Add the team
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        act({ action: "cancel" }, "Tournament cancelled", "Could not cancel")
                      }
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden />
                      Cancel
                    </Button>
                    {allRoundsPaired && currentComplete ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() =>
                          act({ action: "finish" }, "Tournament finished", "Could not finish")
                        }
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden />
                        Finish tournament
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy || players.length < 2 || !currentComplete || !started}
                        onClick={() =>
                          act({}, `Round ${roundsDone + 1} paired`, "Could not pair the round")
                        }
                      >
                        Pair round {roundsDone + 1}
                      </Button>
                    )}
                  </>
                ) : null}
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => void deleteTournament()}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  Delete
                </Button>
              </div>
            }
          />
          {tournament.status !== "completed" && tournament.status !== "cancelled" ? (
            <CardBody>
              <p className="text-sm text-muted">
                {players.length < 2
                  ? `Join now, or Add the team to put members on the field. You are left off unless you tap Join. Pairing starts at ${joinOpensAt} and needs at least two players.`
                  : !started
                    ? `The field is ready. Pairing starts at ${joinOpensAt}.`
                    : !currentComplete
                      ? `Round ${roundsDone} is still being played. Standings refresh automatically.`
                      : allRoundsPaired
                        ? "Every round has been played. Finishing locks the final standings."
                        : "Same-score players meet (top half vs bottom half). The next round starts on its own after the pause."}
              </p>
            </CardBody>
          ) : (
            <CardBody>
              <p className="text-sm text-muted">
                Delete removes this event, its pairings, and its boards from the team.
              </p>
            </CardBody>
          )}
        </Card>
      ) : null}

      {tournament.status === "cancelled" ? (
        <Card className="mb-5">
          <CardBody>
            <p className="text-sm font-semibold text-danger">This tournament was cancelled.</p>
          </CardBody>
        </Card>
      ) : null}

      <Card className="mb-5">
        <CardHeader eyebrow="Standings" title={`Leaderboard (${players.length})`} />
        <CardBody className="p-3 sm:p-4">
          {players.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-5 w-5" />}
              title="Nobody has joined yet"
              description={
                started
                  ? "Being on the team does not put you on this event. Tap Join, or the leader can add the whole team."
                  : `Tap Join now, or the leader can add the whole team. Pairing starts at ${joinOpensAt}.`
              }
            />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH className="w-10">#</TH>
                  <TH>Player</TH>
                  <TH className="text-right">Rating</TH>
                  <TH className="text-right">Points</TH>
                  <TH className="text-right">
                    <abbr title="Sonneborn-Berger, the tiebreak">SB</abbr>
                  </TH>
                  <TH className="text-right">
                    <abbr title="Performance rating this event">Perf</abbr>
                  </TH>
                  <TH>Games</TH>
                  <TH className="text-right">W/D/L</TH>
                </tr>
              </THead>
              <TBody>
                {standings.map((s) => {
                  const meta = playerMeta[s.userId];
                  const label = playerDisplayName({
                    name: meta?.name,
                    username: meta?.username ?? s.username,
                  });
                  const isBot = meta?.isBot ?? players.find((p) => p.userId === s.userId)?.isBot;
                  return (
                  <TR key={s.userId} className={s.userId === profile?.uid ? "bg-brand-tint" : undefined}>
                    <TD className="font-mono tabular text-muted">{s.rank}</TD>
                    <TD className="font-semibold">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          name={label}
                          photoURL={meta?.photoURL}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <PlayerLink
                              username={meta?.username ?? s.username}
                              name={meta?.name}
                              className="truncate"
                            />
                            {isBot ? (
                              <Badge tone="ink" className="px-1.5 py-0 text-[9px] uppercase">
                                Bot
                              </Badge>
                            ) : null}
                          </span>
                          {s.hadBye ? (
                            <span className="text-xs font-normal text-muted">bye</span>
                          ) : null}
                        </div>
                      </div>
                    </TD>
                    <TD className="text-right font-mono tabular text-muted">{s.rating}</TD>
                    <TD className="text-right font-mono tabular font-bold">
                      {formatPoints(s.points)}
                    </TD>
                    <TD className="text-right font-mono tabular text-muted">
                      {formatPoints(s.sonnebornBerger)}
                    </TD>
                    <TD className="text-right font-mono tabular text-muted">{s.performance}</TD>
                    <TD className="font-mono tabular text-xs tracking-wide text-muted">
                      {s.sheet.length ? s.sheet.map((c) => c || "·").join(" ") : "—"}
                    </TD>
                    <TD className="text-right font-mono tabular text-muted">
                      {s.wins}/{s.draws}/{s.losses}
                    </TD>
                  </TR>
                );})}
              </TBody>
            </Table>
          )}
        </CardBody>
      </Card>

      {/* Unpaired players waiting for next round */}
      {unpaired.length > 0 && tournament.status === "in_progress" ? (
        <Card className="mb-5">
          <CardHeader
            eyebrow={`Round ${roundsDone}`}
            title={`Waiting for round ${roundsDone + 1} (${unpaired.length})`}
          />
          <CardBody>
            <p className="mb-3 text-sm text-muted">
              {unpaired.length === 1 ? "This player joined" : "These players joined"} after round{" "}
              {roundsDone} was paired and{" "}
              {unpaired.length === 1 ? "will sit" : "will sit"} the next round.
            </p>
            <div className="flex flex-wrap gap-2">
              {unpaired.map((p) => {
                const meta = playerMeta[p.userId];
                const label = playerDisplayName({ name: meta?.name, username: meta?.username ?? p.username });
                return (
                  <div key={p.userId} className="flex items-center gap-2 rounded-full border border-ink/10 bg-canvas px-3 py-1.5">
                    <UserAvatar name={label} photoURL={meta?.photoURL} size="xs" />
                    <span className="text-sm font-semibold">{label}</span>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {rounds.length > 0 ? (
        <div className="space-y-6">
          {rounds.map(({ round, pairings }) => {
            const livePairings = pairings.filter((p) => !p.bye && !p.result && p.gameId);
            const donePairings = pairings.filter((p) => p.bye || p.result || !p.gameId);
            return (
              <Card key={round}>
                <CardHeader eyebrow={`Round ${round}`} title="Pairings" />
                <CardBody className="p-3 sm:p-4 space-y-4">

                  {/* ── Live boards ── */}
                  {livePairings.length > 0 ? (
                    <div className={
                      livePairings.length === 1
                        ? "max-w-xs"
                        : livePairings.length === 2
                          ? "grid gap-4 sm:grid-cols-2 max-w-xl"
                          : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                    }>
                      {livePairings.map((p) => {
                        const whiteName = playerDisplayName({
                          name: playerMeta[p.whiteUserId]?.name,
                          username: playerMeta[p.whiteUserId]?.username ?? p.whiteUsername,
                        });
                        const blackName = playerDisplayName({
                          name: playerMeta[p.blackUserId]?.name,
                          username: playerMeta[p.blackUserId]?.username ?? p.blackUsername,
                        });
                        // If the current user plays black, flip the board so they're at the bottom.
                        const iViewBlack = p.blackUserId === profile?.uid;
                        return (
                          <LiveBoardCard
                            key={p.gameId}
                            gameId={p.gameId!}
                            boardNumber={p.boardNumber}
                            whiteName={whiteName}
                            blackName={blackName}
                            whitePhotoURL={playerMeta[p.whiteUserId]?.photoURL}
                            blackPhotoURL={playerMeta[p.blackUserId]?.photoURL}
                            flipped={iViewBlack}
                          />
                        );
                      })}
                    </div>
                  ) : null}

                  {/* ── Finished / bye games table ── */}
                  {donePairings.length > 0 ? (
                    <Table>
                      <THead>
                        <tr>
                          <TH className="w-14">Board</TH>
                          <TH>White</TH>
                          <TH>Black</TH>
                          <TH className="text-right">Result</TH>
                          <TH className="text-right">View</TH>
                        </tr>
                      </THead>
                      <TBody>
                        {donePairings.map((p) => (
                          <TR key={`${p.round}-${p.boardNumber}`}>
                            <TD className="font-mono tabular text-muted">
                              {p.bye ? "—" : p.boardNumber}
                            </TD>
                            <TD className="font-semibold">
                              <PlayerLink
                                username={playerMeta[p.whiteUserId]?.username ?? p.whiteUsername}
                                name={playerMeta[p.whiteUserId]?.name}
                                photoURL={playerMeta[p.whiteUserId]?.photoURL}
                                showAvatar
                                avatarSize="sm"
                              />
                            </TD>
                            <TD className={p.bye ? "text-muted" : "font-semibold"}>
                              {p.bye ? (
                                "Bye (1 point)"
                              ) : (
                                <PlayerLink
                                  username={playerMeta[p.blackUserId]?.username ?? p.blackUsername}
                                  name={playerMeta[p.blackUserId]?.name}
                                  photoURL={playerMeta[p.blackUserId]?.photoURL}
                                  showAvatar
                                  avatarSize="sm"
                                />
                              )}
                            </TD>
                            <TD className="text-right">
                              {p.bye ? (
                                <Badge tone="neutral">bye</Badge>
                              ) : p.result === "white" ? (
                                <Badge tone="success">1 – 0</Badge>
                              ) : p.result === "black" ? (
                                <Badge tone="success">0 – 1</Badge>
                              ) : p.result === "draw" ? (
                                <Badge tone="neutral">½ – ½</Badge>
                              ) : (
                                <Badge tone="info">playing</Badge>
                              )}
                            </TD>
                            <TD className="text-right">
                              {p.bye || !p.gameId ? (
                                <span className="text-xs text-muted">—</span>
                              ) : (
                                <Button asChild size="sm" variant="ghost">
                                  <Link href={`/play/live/${p.gameId}`}>
                                    <Eye className="h-3 w-3" aria-hidden />
                                    View
                                  </Link>
                                </Button>
                              )}
                            </TD>
                          </TR>
                        ))}
                      </TBody>
                    </Table>
                  ) : null}
                </CardBody>
              </Card>
            );
          })}
        </div>
      ) : null}
    </Container>
  );
}
