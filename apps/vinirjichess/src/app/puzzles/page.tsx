"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Crown, Flame, Medal, Puzzle, Sparkles, Swords, Timer, Trophy, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/apiClient";
import { Container, PageHeader } from "@/components/PageShell";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { SignInCta } from "@/components/SignInCta";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { PUZZLE_MODES, type PuzzleMode } from "@/server/types/Puzzle";

const MODE_ICON = {
  rush: Timer,
  storm: Flame,
  jet: Zap,
} as const;

interface LeaderboardEntry {
  userId: string;
  username: string;
  name?: string;
  photoURL?: string;
  puzzleRating: number;
  score: number;
  bestStreak: number;
  createdAt?: string;
}

function formatRunAge(iso?: string): string | null {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function rankTone(rank: number): "brand" | "neutral" | "info" | "warning" | "danger" | undefined {
  if (rank === 1) return "brand";
  if (rank === 2) return "neutral";
  if (rank === 3) return "warning";
  return undefined;
}

function PodiumCard({
  entry,
  rank,
  modeLabel,
  isYou,
}: {
  entry: LeaderboardEntry;
  rank: 1 | 2 | 3;
  modeLabel: string;
  isYou: boolean;
}) {
  const height = rank === 1 ? "min-h-[8.5rem]" : "min-h-[7rem]";
  const order = rank === 1 ? "order-2" : rank === 2 ? "order-1" : "order-3";
  const hasIdentity = entry.username && entry.username !== "unknown";

  return (
    <div className={`flex flex-col items-center ${order} ${height} justify-end`}>
      <div
        className={`flex w-full flex-col items-center gap-2 rounded-card border px-2 pb-3 pt-4 text-center ${
          rank === 1
            ? "border-brand/40 bg-brand-tint shadow-sm"
            : "border-ink/10 bg-surface"
        } ${isYou ? "ring-2 ring-brand/35" : ""}`}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-sunken">
          {rank === 1 ? (
            <Trophy className="h-3.5 w-3.5 text-brand" aria-hidden />
          ) : (
            <Medal className={`h-3.5 w-3.5 ${rank === 2 ? "text-muted" : "text-warning"}`} aria-hidden />
          )}
        </span>
        {hasIdentity ? (
          <div className="flex flex-col items-center gap-1">
            <UserAvatar name={entry.name || entry.username} photoURL={entry.photoURL} size="sm" />
            <span className="max-w-full truncate text-xs font-semibold text-ink">
              {entry.username}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <UserAvatar name={entry.name || "Player"} photoURL={entry.photoURL} size="sm" />
            <span className="text-xs font-semibold text-ink">Player</span>
          </div>
        )}
        <p className="font-mono text-2xl font-light tabular leading-none text-ink">{entry.score}</p>
        <p className="text-[10px] text-muted">
          {modeLabel} · streak {entry.bestStreak}
        </p>
        {isYou ? <Badge tone="brand">You</Badge> : null}
      </div>
      <span className="mt-1.5 font-mono text-xs font-semibold tabular text-muted">#{rank}</span>
    </div>
  );
}

export default function PuzzlesPage() {
  const { user, profile, loading } = useAuth();
  const [mode, setMode] = useState<PuzzleMode>("rush");
  const [board, setBoard] = useState<LeaderboardEntry[] | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiFetch<{ entries: LeaderboardEntry[] }>(`/api/puzzles/leaderboard?mode=${mode}`)
      .then((data) => !cancelled && setBoard(data.entries))
      .catch(() => !cancelled && setBoard([]));
    return () => {
      cancelled = true;
    };
  }, [user, mode]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ runs: { mode: string; score: number }[] }>("/api/puzzles/run")
      .then((data) => {
        const tally: Record<string, number> = {};
        for (const run of data.runs) {
          tally[run.mode] = Math.max(tally[run.mode] ?? 0, run.score);
        }
        setBest(tally);
      })
      .catch(() => setBest({}));
  }, [user]);

  const topScore = board?.[0]?.score ?? 0;
  const topStreak = board?.reduce((max, e) => Math.max(max, e.bestStreak), 0) ?? 0;
  const yourRow = board?.find((e) => e.userId === profile?.uid);
  const yourRank = board?.findIndex((e) => e.userId === profile?.uid);

  const leaderboardStats = useMemo(() => {
    if (!board?.length) return null;
    const parts = [`${board.length} player${board.length === 1 ? "" : "s"}`, `Top score ${topScore}`];
    if (topStreak > 0) parts.push(`Best streak ${topStreak}`);
    if (yourRow && yourRank !== undefined && yourRank >= 0) {
      parts.push(`You: #${yourRank + 1} (${yourRow.score} solved)`);
    } else if (best[mode] !== undefined) {
      parts.push(`Your best ${best[mode]}`);
    }
    return parts.join(" · ");
  }, [board, topScore, topStreak, yourRow, yourRank, best, mode]);

  if (!loading && !user) {
    return (
      <Container size="md">
        <PageHeader eyebrow="Train" title="Puzzles" />
        <EmptyState
          icon={<Puzzle className="h-5 w-5" />}
          title="Sign in to train"
          description="Your puzzle rating and best scores are saved to your account."
          mascot="Puzzles are more fun together!"
          action={<SignInCta next="/puzzles" />}
        />
      </Container>
    );
  }

  return (
    <Container size="md" className="pb-12">
      <PageHeader
        eyebrow="Train"
        title="Puzzles"
        description="A new set of generated puzzles every run. Solve as many as you can before the clock runs out."
      />

      <ul className="mb-8 grid gap-3 sm:grid-cols-3">
        {Object.values(PUZZLE_MODES).map((config) => {
          const Icon = MODE_ICON[config.id];
          return (
            <li key={config.id}>
              <Link href={`/puzzles/${config.id}`} className="block h-full rounded-card">
                <Card interactive className="h-full">
                  <CardBody className="flex h-full flex-col gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-well-green">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <p className="text-base font-semibold tracking-tight text-ink">
                      {config.name}
                    </p>
                    <p className="flex-1 text-sm text-muted">{config.tagline}</p>
                    {best[config.id] !== undefined ? (
                      <Badge tone="brand">Best {best[config.id]}</Badge>
                    ) : (
                      <Badge>Not played yet</Badge>
                    )}
                  </CardBody>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="mate-storms" className="mb-8">
        <h2 id="mate-storms" className="text-lg font-semibold tracking-tight text-ink">
          Mate storms
        </h2>
        <p className="mb-3 text-sm text-muted">
          Timed mates from the Training Lab. Scores stay on this device and do not change your puzzle
          rating.
        </p>
        <ul className="grid gap-3 sm:grid-cols-3">
          <li>
            <Link href="/lab/mate-in-one#storm" className="block h-full rounded-card">
              <Card interactive className="h-full">
                <CardBody className="flex h-full flex-col gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-well-rose">
                    <Crown className="h-4 w-4" aria-hidden />
                  </span>
                  <p className="text-base font-semibold tracking-tight text-ink">
                    Mate in one puzzle storm
                  </p>
                  <p className="flex-1 text-sm text-muted">
                    Three minutes. Random mate in one from the mixed set.
                  </p>
                </CardBody>
              </Card>
            </Link>
          </li>
          <li>
            <Link href="/lab/mate-in-two#storm" className="block h-full rounded-card">
              <Card interactive className="h-full">
                <CardBody className="flex h-full flex-col gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-well-gold">
                    <Swords className="h-4 w-4" aria-hidden />
                  </span>
                  <p className="text-base font-semibold tracking-tight text-ink">
                    Mate in two puzzle storm
                  </p>
                  <p className="flex-1 text-sm text-muted">
                    Three minutes. Random mate in two from the set.
                  </p>
                </CardBody>
              </Card>
            </Link>
          </li>
          <li>
            <Link href="/lab/vinirji-storm" className="block h-full rounded-card">
              <Card interactive className="h-full">
                <CardBody className="flex h-full flex-col gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-well-orange">
                    <Sparkles className="h-4 w-4" aria-hidden />
                  </span>
                  <p className="text-base font-semibold tracking-tight text-ink">
                    Vinirji Puzzle Storm
                  </p>
                  <p className="flex-1 text-sm text-muted">
                    Three minutes. A mix of every mate in one and mate in two.
                  </p>
                </CardBody>
              </Card>
            </Link>
          </li>
        </ul>
      </section>

      <Card>
        <CardHeader
          eyebrow="Leaderboard"
          title="Top scores"
          action={<Trophy className="h-4 w-4 text-ink" aria-hidden />}
        />
        <CardBody className="p-3 sm:p-4">
          <Tabs value={mode} onValueChange={(v) => setMode(v as PuzzleMode)}>
            <TabsList className="mb-3">
              {Object.values(PUZZLE_MODES).map((config) => (
                <TabsTrigger key={config.id} value={config.id}>
                  {config.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {Object.values(PUZZLE_MODES).map((config) => (
              <TabsContent key={config.id} value={config.id}>
                {board === null ? (
                  <div className="space-y-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-9" />
                    ))}
                  </div>
                ) : board.length === 0 ? (
                  <EmptyState
                    title="No scores yet"
                    description={`Be the first to post a ${config.name} score.`}
                    action={
                      <Link href={`/puzzles/${config.id}`} className="text-sm font-medium text-ink underline">
                        Play {config.name}
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {leaderboardStats ? (
                      <p className="text-xs text-muted">{leaderboardStats}</p>
                    ) : null}

                    {board.length >= 3 ? (
                      <div className="grid grid-cols-3 items-end gap-2 sm:gap-3">
                        <PodiumCard
                          entry={board[1]}
                          rank={2}
                          modeLabel={config.name}
                          isYou={board[1].userId === profile?.uid}
                        />
                        <PodiumCard
                          entry={board[0]}
                          rank={1}
                          modeLabel={config.name}
                          isYou={board[0].userId === profile?.uid}
                        />
                        <PodiumCard
                          entry={board[2]}
                          rank={3}
                          modeLabel={config.name}
                          isYou={board[2].userId === profile?.uid}
                        />
                      </div>
                    ) : null}

                    <Table>
                      <THead>
                        <tr>
                          <TH className="w-10">#</TH>
                          <TH>Player</TH>
                          <TH className="hidden text-right sm:table-cell">Rating</TH>
                          <TH className="text-right">Solved</TH>
                          <TH className="text-right">Streak</TH>
                        </tr>
                      </THead>
                      <TBody>
                        {board.map((entry, i) => {
                          const rank = i + 1;
                          const isYou = entry.userId === profile?.uid;
                          const hasIdentity = entry.username && entry.username !== "unknown";
                          const runAge = formatRunAge(entry.createdAt);
                          const streakHot = entry.bestStreak >= 10;

                          return (
                            <TR
                              key={entry.userId}
                              className={isYou ? "bg-brand-tint" : undefined}
                            >
                              <TD className="font-mono tabular">
                                {rank <= 3 ? (
                                  <Badge tone={rankTone(rank)} className="min-w-[1.75rem] justify-center px-1.5">
                                    {rank}
                                  </Badge>
                                ) : (
                                  <span className="text-muted">{rank}</span>
                                )}
                              </TD>
                              <TD>
                                <div className="flex min-w-0 items-center gap-2">
                                  {hasIdentity ? (
                                    <div className="flex min-w-0 flex-1 items-center gap-2">
                                      <UserAvatar
                                        name={entry.name || entry.username}
                                        photoURL={entry.photoURL}
                                        size="sm"
                                      />
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-ink">
                                          {entry.username}
                                        </p>
                                        {entry.name && entry.name !== entry.username ? (
                                          <p className="truncate text-[11px] text-muted">{entry.name}</p>
                                        ) : runAge ? (
                                          <p className="truncate text-[11px] text-muted">Set {runAge}</p>
                                        ) : null}
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      <UserAvatar
                                        name={entry.name || "Player"}
                                        photoURL={entry.photoURL}
                                        size="sm"
                                      />
                                      <span className="text-sm font-medium text-ink">Player</span>
                                    </>
                                  )}
                                  {isYou ? (
                                    <Badge tone="brand" className="shrink-0">
                                      You
                                    </Badge>
                                  ) : null}
                                </div>
                              </TD>
                              <TD className="hidden text-right font-mono tabular text-muted sm:table-cell">
                                {entry.puzzleRating}
                              </TD>
                              <TD className="text-right">
                                <span className="font-mono text-base font-semibold tabular text-ink">
                                  {entry.score}
                                </span>
                              </TD>
                              <TD className="text-right">
                                <span
                                  className={`inline-flex items-center justify-end gap-0.5 font-mono tabular ${
                                    streakHot ? "font-semibold text-ink" : "text-muted"
                                  }`}
                                >
                                  {streakHot ? (
                                    <Flame className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden />
                                  ) : null}
                                  {entry.bestStreak}
                                </span>
                              </TD>
                            </TR>
                          );
                        })}
                      </TBody>
                    </Table>
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardBody>
      </Card>
    </Container>
  );
}
