"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Eye, Swords, Zap, ArrowRight, Flame, Rabbit, Turtle, LayoutGrid, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { TIME_CONTROLS } from "@/lib/countdown";
import { useTeamPlayRequests } from "@/hooks/useTeamPlayRequests";
import { useTeamRealtime } from "@/hooks/useTeamRealtime";
import { timeControlLabel } from "@/server/types/Tournament";
import type { TeamMemberPublic } from "@/server/types/Team";
import type {
  ColorPreference,
  TeamLiveGame,
  TeamPlayRequest,
} from "@/server/types/TeamPlayRequest";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlayerLink } from "@/components/PlayerLink";
import { UserAvatar } from "@/components/UserAvatar";
import { BoardThumbnail } from "@/components/chess/BoardThumbnail";
import { BoardFrame } from "@/components/chess/BoardFrame";
import { cn } from "@/lib/cn";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const BRAG = "#bf8a1c";

type PanelTab = "new" | "games" | "friends";

function playTimeLabel(
  tc: { initialMs: number; incrementMs: number } | { initial: number; increment: number },
) {
  if ("initialMs" in tc) {
    return timeControlLabel({ initial: tc.initialMs, increment: tc.incrementMs });
  }
  return timeControlLabel({ initial: tc.initial, increment: tc.increment });
}

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function requestTone(status: TeamPlayRequest["status"]) {
  if (status === "pending") return "info" as const;
  if (status === "accepted") return "success" as const;
  return "neutral" as const;
}

const COLORS: { value: ColorPreference; label: string }[] = [
  { value: "random", label: "Random" },
  { value: "white", label: "White" },
  { value: "black", label: "Black" },
];

const TC_META: {
  icon: LucideIcon;
  group: "Bullet" | "Blitz" | "Rapid" | "Classical";
  short: string;
}[] = [
  { icon: Flame, group: "Blitz", short: "3 min" },
  { icon: Flame, group: "Blitz", short: "5 min" },
  { icon: Rabbit, group: "Rapid", short: "10 min" },
  { icon: Rabbit, group: "Rapid", short: "15 | 10" },
  { icon: Turtle, group: "Classical", short: "30 min" },
];

async function waitForLiveServer(ms = 2500) {
  const base = (process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001").replace(/\/$/, "");
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const res = await fetch(`${base}/health`, { cache: "no-store" });
      if (res.ok) return true;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

function SeatBar({
  name,
  photoURL,
  clockMs,
  hint,
}: {
  name: string;
  photoURL?: string;
  clockMs: number;
  hint?: string;
}) {
  return (
    <div className="flex h-8 shrink-0 items-center justify-between gap-2 px-0.5 sm:h-9 lg:h-10">
      <div className="flex min-w-0 items-center gap-2">
        <UserAvatar name={name} photoURL={photoURL} size="xs" className="sm:h-7 sm:w-7" />
        <div className="min-w-0">
          <p className="truncate text-[12px] font-bold leading-tight text-ink sm:text-[13px]">{name}</p>
          {hint ? <p className="truncate text-[10px] leading-tight text-muted">{hint}</p> : null}
        </div>
      </div>
      <div className="min-w-[3.75rem] rounded-control border border-ink/12 bg-canvas px-2 py-0.5 text-center font-mono text-sm font-bold tabular-nums text-ink sm:min-w-[4.25rem] sm:text-base">
        {formatClock(clockMs)}
      </div>
    </div>
  );
}

export function TeamPlaySection({
  teamId,
  members,
  myUserId,
  onlineUserIds,
  focusChallengeId,
}: {
  teamId: string;
  members: TeamMemberPublic[];
  myUserId: string;
  /** UIDs currently connected to the live server (team lobby or a board). */
  onlineUserIds?: ReadonlySet<string>;
  /** requestId from ?challenge= URL param — scroll to and highlight this challenge. */
  focusChallengeId?: string;
}) {
  const { requests, loading, reload } = useTeamPlayRequests(teamId, true);
  const [busy, setBusy] = useState(false);
  const [timeControlIndex, setTimeControlIndex] = useState("2");
  const [colorPreference, setColorPreference] = useState<ColorPreference>("random");
  const [liveGames, setLiveGames] = useState<TeamLiveGame[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelTab>(focusChallengeId ? "friends" : "new");

  const me = members.find((m) => m.userId === myUserId);
  const teammates = members.filter((m) => m.userId !== myUserId);
  const tc = TIME_CONTROLS[Number(timeControlIndex)] ?? TIME_CONTROLS[2];
  const tcMeta = TC_META[Number(timeControlIndex)] ?? TC_META[2]!;

  const incomingDirect = requests.filter(
    (r) => r.kind === "direct" && r.toUserId === myUserId && r.status === "pending",
  );
  const openChallenges = requests.filter(
    (r) => r.kind === "open" && r.status === "pending" && r.fromUserId !== myUserId,
  );
  // Accepted is per-game: hide once the board is finished / gone from live-games.
  const liveGameIds = new Set(liveGames.map((g) => g.gameId));
  const outgoing = requests.filter((r) => {
    if (r.fromUserId !== myUserId) return false;
    if (r.status === "pending") return true;
    if (r.status === "accepted" && r.gameId && liveGameIds.has(r.gameId)) return true;
    return false;
  });
  const myOpenChallenge = outgoing.find((r) => r.kind === "open" && r.status === "pending");
  const inbox = [...incomingDirect, ...openChallenges];

  const loadLive = async () => {
    try {
      const data = await apiFetch<{ games: TeamLiveGame[] }>(`/api/teams/${teamId}/live-games`);
      setLiveGames(data.games ?? []);
    } catch {
      /* keep last */
    }
  };

  useEffect(() => {
    void loadLive();
    const id = setInterval(() => void loadLive(), 4_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId]);

  useTeamRealtime(teamId, true, (kind) => {
    if (kind === "play" || kind === "team") void loadLive();
  });

  const openedAcceptsRef = useRef<Set<string>>(new Set());
  const focusedChallengeRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    // Site-wide LiveGameWatcher owns accept toast + redirect (works on puzzles too).
    // Keep a thin backup here only if the watcher has not already claimed this game.
    const acceptedOutgoing = requests.find(
      (r) =>
        r.fromUserId === myUserId &&
        r.status === "accepted" &&
        r.gameId &&
        !openedAcceptsRef.current.has(r.requestId),
    );
    if (!acceptedOutgoing?.gameId) return;

    const gameKey = `vinirji:opened-accept-game:${acceptedOutgoing.gameId}`;
    if (typeof window !== "undefined" && sessionStorage.getItem(gameKey)) {
      openedAcceptsRef.current.add(acceptedOutgoing.requestId);
      return;
    }

    const live = liveGames.find((g) => g.gameId === acceptedOutgoing.gameId);
    const ageMs = Date.now() - new Date(acceptedOutgoing.createdAt).getTime();
    const stillLive =
      live && (live.status === "active" || live.status === "waiting");
    const freshlyAccepted = !live && ageMs < 90_000;
    if (!stillLive && !freshlyAccepted) {
      openedAcceptsRef.current.add(acceptedOutgoing.requestId);
      return;
    }

    openedAcceptsRef.current.add(acceptedOutgoing.requestId);
    try {
      sessionStorage.setItem(gameKey, "1");
    } catch {
      /* ignore */
    }
    toast.success("Challenge accepted — opening board");
    void waitForLiveServer().then(() => {
      window.location.href = `/play/live/${acceptedOutgoing.gameId}`;
    });
  }, [requests, myUserId, liveGames]);

  useEffect(() => {
    if (!liveGames.length) {
      setSelectedGameId(null);
      return;
    }
    if (!selectedGameId || !liveGames.some((g) => g.gameId === selectedGameId)) {
      const yours = liveGames.find((g) => g.youPlay);
      setSelectedGameId(yours?.gameId ?? liveGames[0]!.gameId);
    }
  }, [liveGames, selectedGameId]);

  // When arriving via push-notification deep-link, switch to friends panel and scroll to challenge.
  useEffect(() => {
    if (!focusChallengeId || loading) return;
    setPanel("friends");
    const el = focusedChallengeRef.current;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [focusChallengeId, loading, requests]);

  const selected = useMemo(
    () => liveGames.find((g) => g.gameId === selectedGameId) ?? null,
    [liveGames, selectedGameId],
  );

  const createRequest = async (kind: "direct" | "open", toUserId?: string) => {
    setBusy(true);
    try {
      await apiFetch(`/api/teams/${teamId}/play-requests`, {
        method: "POST",
        body: JSON.stringify({
          kind,
          toUserId,
          initialMs: tc.initial,
          incrementMs: tc.increment,
          colorPreference,
        }),
      });
      toast.success(kind === "direct" ? "Challenge sent" : "Open challenge posted");
      await reload();
      setPanel("new");
    } catch (err) {
      toast.error("Could not send challenge", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const accept = async (requestId: string) => {
    setBusy(true);
    try {
      const result = await apiFetch<{ gameId: string }>(
        `/api/teams/${teamId}/play-requests/${requestId}/accept`,
        { method: "POST" },
      );
      toast.success("Game ready — opening board");
      await reload();
      await loadLive();
      await waitForLiveServer();
      window.location.href = `/play/live/${result.gameId}`;
    } catch (err) {
      toast.error("Could not accept", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const decline = async (requestId: string) => {
    setBusy(true);
    try {
      await apiFetch(`/api/teams/${teamId}/play-requests/${requestId}/decline`, {
        method: "POST",
      });
      toast.success("Challenge declined");
      await reload();
    } catch (err) {
      toast.error("Could not decline", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (requestId: string) => {
    setBusy(true);
    try {
      await apiFetch(`/api/teams/${teamId}/play-requests/${requestId}`, {
        method: "DELETE",
      });
      toast.success("Challenge cancelled");
      await reload();
    } catch (err) {
      toast.error("Could not cancel", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const boardFen = selected?.fen || START_FEN;
  const memberById = useMemo(() => {
    const map = new Map(members.map((m) => [m.userId, m]));
    return map;
  }, [members]);

  // Orientation: your color at the bottom when you play; otherwise white on top for spectators.
  const topSeatId = selected
    ? selected.youPlay === "white"
      ? selected.blackUserId
      : selected.youPlay === "black"
        ? selected.whiteUserId
        : selected.whiteUserId
    : undefined;
  const bottomSeatId = selected
    ? selected.youPlay === "white"
      ? selected.whiteUserId
      : selected.youPlay === "black"
        ? selected.blackUserId
        : myUserId
    : myUserId;

  const topMember = topSeatId ? memberById.get(topSeatId) : undefined;
  const bottomMember = bottomSeatId ? memberById.get(bottomSeatId) : me;

  const topName = selected
    ? selected.youPlay === "white"
      ? selected.blackUsername
      : selected.youPlay === "black"
        ? selected.whiteUsername
        : selected.whiteUsername
    : "Opponent";
  const bottomName =
    bottomMember?.name ||
    bottomMember?.username ||
    me?.name ||
    me?.username ||
    "You";
  const clockPreview = selected?.timeControl.initial ?? tc.initial;

  const groups = ["Blitz", "Rapid", "Classical"] as const;

  return (
    <Card
      role="region"
      aria-label="Team play"
      className="grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      {/* Board column: seats around a square board */}
      <div className="flex min-w-0 flex-col gap-2 border-b border-ink/10 p-3 sm:p-4 lg:border-b-0 lg:border-r">
        <SeatBar
          name={topMember?.name || topName}
          photoURL={topMember?.photoURL}
          clockMs={clockPreview}
          hint={
            selected
              ? topMember
                ? `${topMember.ratings.rapid} rapid · ${selected.status === "active" ? "Live" : "Ready"}`
                : selected.status === "active"
                  ? "Live"
                  : "Ready"
              : "Waiting"
          }
        />

        <div className="mx-auto w-full max-w-[30rem]">
          <BoardFrame className="w-full !rounded-lg !border-ink/15 !p-1 !shadow-none">
            <BoardThumbnail
              fen={boardFen}
              className="!aspect-square h-full w-full !rounded-[2px] border-0 shadow-none"
              label={
                selected ? `${selected.whiteUsername} vs ${selected.blackUsername}` : "New game"
              }
            />
          </BoardFrame>
        </div>

        <div>
          <SeatBar
            name={bottomName}
            photoURL={bottomMember?.photoURL ?? me?.photoURL}
            clockMs={clockPreview}
            hint={
              bottomMember
                ? `${bottomMember.ratings.rapid} rapid`
                : me
                  ? `${me.ratings.rapid} rapid`
                  : undefined
            }
          />
          {selected ? (
            <div className="mt-0.5 flex items-center justify-between gap-2 px-0.5">
              <p className="truncate text-[11px] text-muted">
                <span className="font-semibold text-ink">{selected.whiteUsername}</span>
                <span className="mx-1 text-faint">vs</span>
                <span className="font-semibold text-ink">{selected.blackUsername}</span>
              </p>
              <Button size="sm" asChild>
                <Link href={`/play/live/${selected.gameId}`}>
                  {selected.youPlay ? (
                    <>
                      <Swords className="h-3.5 w-3.5" aria-hidden />
                      Play
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden />
                      Watch
                    </>
                  )}
                </Link>
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* New Game sidebar */}
      <div className="flex min-w-0 flex-col bg-surface">
          <div className="flex shrink-0 border-b border-ink/10">
            {(
              [
                { id: "new" as const, label: "New Game" },
                { id: "games" as const, label: "Games", count: liveGames.length || undefined },
                { id: "friends" as const, label: "Friends", count: inbox.length || undefined },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPanel(tab.id)}
                className={cn(
                  "relative flex-1 px-1 py-1.5 text-[10px] font-semibold uppercase tracking-wide transition-colors sm:px-2 sm:py-2 sm:text-[11px] md:py-2.5 md:text-[12px]",
                  panel === tab.id ? "text-ink" : "text-muted hover:text-ink",
                )}
              >
                {tab.label}
                {"count" in tab && tab.count ? (
                  <span className="ml-1 font-mono text-[10px] tabular-nums text-brand-ink/70">
                    {tab.count}
                  </span>
                ) : null}
                {panel === tab.id ? (
                  <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand" />
                ) : null}
              </button>
            ))}
          </div>

          {panel === "new" ? (
            <div className="flex max-h-[32rem] flex-1 flex-col gap-2 overflow-y-auto p-3 sm:gap-3 sm:p-4">
              {/* Desktop summary card */}
              <div className="hidden rounded-control border border-ink/10 bg-surface px-3 py-2.5 sm:block">
                <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
                  {(() => { const Icon = tcMeta.icon; return <Icon className="h-4 w-4" style={{ color: BRAG }} aria-hidden />; })()}
                  {tc.label}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">Open board</p>
              </div>

              {/* Mobile: one dense chip row. Desktop: grouped grids */}
              <div className="sm:hidden">
                <div className="flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {TIME_CONTROLS.map((item, i) => {
                    const meta = TC_META[i]!;
                    const active = String(i) === timeControlIndex;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setTimeControlIndex(String(i))}
                        className={cn(
                          "flex shrink-0 items-center gap-1 rounded-control border px-2.5 py-1.5 text-[12px] font-bold",
                          active
                            ? "border-brand bg-brand-tint text-ink"
                            : "border-ink/10 bg-canvas text-ink",
                        )}
                      >
                        {(() => { const Icon = meta.icon; return <Icon className="h-3.5 w-3.5" style={{ color: BRAG }} aria-hidden />; })()}
                        {meta.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="hidden space-y-3 sm:block">
                {groups.map((group) => {
                  const items = TIME_CONTROLS.map((item, i) => ({ item, i, meta: TC_META[i]! })).filter(
                    (x) => x.meta.group === group,
                  );
                  if (!items.length) return null;
                  return (
                    <div key={group}>
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                        {(() => { const Icon = items[0]!.meta.icon; return <Icon className="h-3.5 w-3.5" style={{ color: BRAG }} aria-hidden />; })()}
                        {group}
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {items.map(({ item, i, meta }) => {
                          const active = String(i) === timeControlIndex;
                          return (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => setTimeControlIndex(String(i))}
                              className={cn(
                                "rounded-control border px-2.5 py-2.5 text-left text-[13px] font-bold transition-colors",
                                active
                                  ? "border-brand bg-brand-tint text-ink shadow-sm"
                                  : "border-ink/10 bg-surface text-ink hover:border-ink/25",
                              )}
                            >
                              <span className="flex items-center gap-1.5">
                                {(() => { const Icon = meta.icon; return <Icon className="h-4 w-4" style={{ color: BRAG }} aria-hidden />; })()}
                                {meta.short}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-pill border border-ink/10 bg-canvas p-0.5 sm:bg-surface sm:p-1">
                {COLORS.map((c) => {
                  const active = colorPreference === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setColorPreference(c.value)}
                      className={cn(
                        "rounded-pill px-1 py-0.5 text-[10px] font-bold transition-colors sm:px-2 sm:py-1.5 sm:text-[11px]",
                        active ? "bg-ink text-canvas" : "text-muted hover:text-ink",
                      )}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>

              {myOpenChallenge ? (
                <div className="flex items-center justify-between gap-2 rounded-control border border-ink/10 bg-surface px-2 py-1.5 sm:px-3 sm:py-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">Challenge live</p>
                    <p className="text-[11px] text-muted">
                      {playTimeLabel(myOpenChallenge.timeControl)} · waiting for a teammate
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void cancel(myOpenChallenge.requestId)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  className="h-8 w-full rounded-pill text-[13px] font-semibold sm:h-10 sm:text-[14px] lg:h-12 lg:text-[15px]"
                  disabled={busy}
                  onClick={() => void createRequest("open")}
                >
                  <Zap className="h-4 w-4" aria-hidden />
                  Start game
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              )}

              <div className="mt-auto hidden grid-cols-2 gap-1.5 border-t border-ink/8 pt-3 sm:mt-auto sm:grid">
                <Button
                  size="sm"
                  variant="secondary"
                  className="justify-center rounded-control"
                  onClick={() => setPanel("friends")}
                >
                  <Swords className="h-3.5 w-3.5" aria-hidden />
                  Play a friend
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="justify-center rounded-control"
                  onClick={() => setPanel("games")}
                >
                  <LayoutGrid className="h-3.5 w-3.5" style={{ color: BRAG }} aria-hidden />
                  Live boards
                </Button>
              </div>
            </div>
          ) : null}

          {panel === "games" ? (
            <div className="flex max-h-[32rem] flex-1 flex-col gap-2 overflow-y-auto p-3 sm:p-4">
              {liveGames.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">
                  No live team boards yet. Start a game and teammates can watch here.
                </p>
              ) : (
                <ul className="space-y-2">
                  {liveGames.map((g) => {
                    const active = g.gameId === selectedGameId;
                    return (
                      <li key={g.gameId}>
                        <button
                          type="button"
                          onClick={() => setSelectedGameId(g.gameId)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-control border p-2 text-left transition-colors",
                            active
                              ? "border-brand bg-brand-tint"
                              : "border-ink/10 bg-surface hover:border-ink/20",
                          )}
                        >
                          <BoardThumbnail fen={g.fen} className="h-14 w-14" label={g.gameId} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-bold text-ink">
                              {g.whiteUsername} vs {g.blackUsername}
                            </span>
                            <span className="text-[11px] text-muted">
                              {g.youPlay ? "You play" : g.status === "active" ? "Watch" : "Starting"} ·{" "}
                              {playTimeLabel(g.timeControl)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}

          {panel === "friends" ? (
            <div className="flex max-h-[32rem] flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Inbox
                </p>
                {loading ? (
                  <p className="text-xs text-muted">Loading…</p>
                ) : inbox.length === 0 ? (
                  <p className="rounded-control bg-surface px-3 py-2.5 text-xs text-muted">
                    No open challenges. Accept one to start automatically.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {inbox.map((r) => {
                      const isFocused = focusChallengeId && r.requestId === focusChallengeId;
                      return (
                        <li
                          key={r.requestId}
                          ref={isFocused ? focusedChallengeRef : undefined}
                          className={cn(
                            "rounded-control border px-2.5 py-2 transition-colors",
                            isFocused
                              ? "border-brand bg-brand-tint ring-1 ring-brand/30"
                              : "border-ink/10 bg-surface",
                          )}
                        >
                          {isFocused ? (
                            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
                              Challenge waiting for you
                            </p>
                          ) : null}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge tone={r.kind === "open" ? "brand" : "ink"}>
                                  {r.kind === "open" ? "Open" : "Direct"}
                                </Badge>
                                <PlayerLink username={r.fromUsername} className="text-[13px] font-bold" />
                              </div>
                              <p className="mt-0.5 text-[11px] text-muted">{playTimeLabel(r.timeControl)}</p>
                            </div>
                            <span className="flex shrink-0 gap-1">
                              {r.fromUserId !== myUserId ? (
                                <Button
                                  size="sm"
                                  className="rounded-pill"
                                  disabled={busy}
                                  onClick={() => void accept(r.requestId)}
                                >
                                  Accept
                                </Button>
                              ) : null}
                              {r.kind === "direct" ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="rounded-pill"
                                  disabled={busy}
                                  onClick={() => void decline(r.requestId)}
                                >
                                  Decline
                                </Button>
                              ) : null}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Teammates
                </p>
                {teammates.length === 0 ? (
                  <p className="text-xs text-muted">Invite players, then challenge them here.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {teammates.map((m) => {
                      const online = Boolean(onlineUserIds?.has(m.userId));
                      return (
                      <li
                        key={m.userId}
                        className="flex items-center gap-2 rounded-control border border-ink/10 bg-surface px-2 py-2"
                      >
                        <span className="relative shrink-0">
                          <UserAvatar name={m.name || m.username} photoURL={m.photoURL} size="sm" />
                          <span
                            className={
                              "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface " +
                              (online ? "bg-success" : "bg-muted")
                            }
                            title={online ? "Online" : "Offline"}
                            aria-label={online ? "Online" : "Offline"}
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <PlayerLink
                            username={m.username}
                            name={m.name}
                            className="block truncate text-[13px] font-bold"
                          />
                          <span className="flex items-center gap-1.5 text-[11px] tabular text-muted">
                            <span className={online ? "font-semibold text-success" : ""}>
                              {online ? "Online" : "Offline"}
                            </span>
                            <span aria-hidden>·</span>
                            <span className="font-mono">{m.ratings.rapid}</span>
                          </span>
                        </span>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy}
                          className="shrink-0 rounded-pill"
                          onClick={() => void createRequest("direct", m.userId)}
                        >
                          <Swords className="h-3.5 w-3.5" aria-hidden />
                          Challenge
                        </Button>
                      </li>
                    );})}
                  </ul>
                )}
              </div>

              {outgoing.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Yours
                  </p>
                  <ul className="space-y-1.5">
                    {outgoing.map((r) => (
                      <li
                        key={r.requestId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-surface/80 px-2.5 py-2"
                      >
                        <div className="min-w-0">
                          <span className="text-[13px] font-bold">
                            {r.kind === "open"
                              ? "Open board"
                              : `To @${members.find((m) => m.userId === r.toUserId)?.username ?? "teammate"}`}
                          </span>
                          <Badge
                            tone={requestTone(r.status)}
                            className="ml-1.5 px-1.5 py-0 text-[10px]"
                          >
                            {r.status === "pending" ? "waiting" : r.status}
                          </Badge>
                        </div>
                        {r.status === "pending" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-pill"
                            disabled={busy}
                            onClick={() => void cancel(r.requestId)}
                          >
                            Cancel
                          </Button>
                        ) : r.gameId ? (
                          <Button size="sm" className="rounded-pill" asChild>
                            <Link href={`/play/live/${r.gameId}`}>Play</Link>
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
      </div>
    </Card>
  );
}
