"use client";

import Link from "next/link";
import { Check, Copy, Puzzle, Swords } from "lucide-react";
import { useUserOnline } from "@/hooks/useUserOnline";
import GamesTable from "@/components/GamesTable";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { usePager } from "@/hooks/usePager";
import { GAMES_FETCH_CAP, GAMES_PAGE_SIZE } from "@/lib/pagination";
import { UserAvatar } from "@/components/UserAvatar";
import { Container } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { AdminAccountCard } from "@/components/AdminAccountCard";
import { BoardThumbnail } from "@/components/chess/BoardThumbnail";
import { cn } from "@/lib/cn";
import { PUZZLE_MODES, type PuzzleMode } from "@/server/types/Puzzle";
import type { PublicComputerGame, PublicPlayerProfile } from "@/server/types/PublicProfile";

type GameFilter = "all" | "win" | "loss" | "draw";
type PuzzleFilter = "all" | PuzzleMode;

function formatRunDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-control px-2.5 py-1 text-xs font-medium transition-colors",
        active ? "bg-ink text-brand" : "bg-brand/35 text-ink hover:bg-brand/55",
      )}
    >
      {children}
    </button>
  );
}

export function PublicProfileView({ data }: { data: PublicPlayerProfile }) {
  const { profile } = useAuth();
  const [copied, setCopied] = useState(false);
  const [gameFilter, setGameFilter] = useState<GameFilter>("all");
  const [puzzleFilter, setPuzzleFilter] = useState<PuzzleFilter>("all");
  const isAdmin = profile?.role === "admin";
  const isOwner = Boolean(profile && profile.username.toLowerCase() === data.username.toLowerCase());
  const { online, ready: presenceReady } = useUserOnline(data.uid);
  const memberSince = data.createdAt
    ? new Date(data.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Unknown";
  const display = data.name || data.username;
  const publicUrl = `vinirjichess.org/${data.username}`;
  const record = data.record ?? {
    wins: data.games.filter((g) => g.result === "win").length,
    losses: data.games.filter((g) => g.result === "loss").length,
    draws: data.games.filter((g) => g.result === "draw").length,
    played: data.games.length,
  };
  const winRate = record.played
    ? `${Math.round((record.wins / record.played) * 100)}%`
    : "—";
  const ratingCells = [
    { label: "Bullet", value: data.ratings.bullet },
    { label: "Blitz", value: data.ratings.blitz },
    { label: "Rapid", value: data.ratings.rapid },
    { label: "Classical", value: data.ratings.classical },
    { label: "Puzzle", value: data.puzzleRating, note: `${data.puzzles.runs} runs` },
  ] as const;
  const bestRating = Math.max(...ratingCells.map((cell) => Number(cell.value) || 0));

  const filteredGames = useMemo(
    () =>
      gameFilter === "all"
        ? data.games
        : data.games.filter((game: PublicComputerGame) => game.result === gameFilter),
    [data.games, gameFilter],
  );
  const filteredRuns = useMemo(
    () =>
      puzzleFilter === "all"
        ? data.puzzles.recent
        : data.puzzles.recent.filter((run) => run.mode === puzzleFilter),
    [data.puzzles.recent, puzzleFilter],
  );
  const gamesPage = usePager(filteredGames, GAMES_PAGE_SIZE, gameFilter);
  const runsPage = usePager(filteredRuns, GAMES_PAGE_SIZE, puzzleFilter);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://www.${publicUrl}`);
      setCopied(true);
      toast.success("Profile link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link");
    }
  };

  return (
    <Container size="lg" className="pb-12 pt-5 sm:pt-7">
      {/* Identity + ratings */}
      <section className="overflow-hidden rounded-[1.1rem] border border-brand/25 bg-surface shadow-[inset_0_1px_0_0_rgba(191,138,28,0.14)]">
        <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
            <span className="relative shrink-0">
              <UserAvatar
                name={display}
                photoURL={data.photoURL}
                size="lg"
                className="h-[4.5rem] w-[4.5rem] text-2xl sm:h-20 sm:w-20"
              />
              <span
                className={cn(
                  "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-[3px] ring-surface",
                  !presenceReady ? "bg-muted/70" : online ? "bg-success" : "bg-muted",
                )}
                title={!presenceReady ? "Checking…" : online ? "Online" : "Offline"}
                aria-label={!presenceReady ? "Status unknown" : online ? "Online" : "Offline"}
              />
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="truncate text-[1.55rem] font-semibold tracking-tight text-ink sm:text-[1.85rem]">
                  {display}
                </h1>
                {data.isBot ? (
                  <Badge tone="ink" className="uppercase">
                    Bot
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-muted">
                <span className="font-semibold text-ink/80">@{data.username}</span>
                <span className="text-faint" aria-hidden>
                  ·
                </span>
                <span
                  className={cn(
                    "font-semibold",
                    !presenceReady ? "text-muted" : online ? "text-success" : "text-muted",
                  )}
                >
                  {!presenceReady ? "…" : online ? "Online" : "Offline"}
                </span>
                <span className="text-faint" aria-hidden>
                  ·
                </span>
                <span className="whitespace-nowrap">Joined {memberSince}</span>
                {data.organisation ? (
                  <>
                    <span className="text-faint" aria-hidden>
                      ·
                    </span>
                    <span className="truncate">{data.organisation}</span>
                  </>
                ) : null}
              </p>
              <p className="mt-1 font-mono text-[11px] text-faint">{publicUrl}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="rounded-pill" onClick={() => void copyLink()}>
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
              {copied ? "Copied" : "Copy link"}
            </Button>
            {isOwner ? (
              <Button asChild size="sm" variant="secondary" className="rounded-pill">
                <Link href="/profile">Edit account</Link>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-ink/8 bg-ink/8 sm:grid-cols-4">
          {[
            { label: "Games", value: record.played },
            { label: "Record", value: `${record.wins}–${record.draws}–${record.losses}` },
            { label: "Win rate", value: winRate },
            { label: "Puzzles", value: data.puzzles.solved },
          ].map((stat) => (
            <div key={stat.label} className="bg-surface px-3.5 py-2.5 sm:px-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{stat.label}</p>
              <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-ink sm:text-lg">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-3.5" aria-label="Ratings">
        <div className="mb-1.5 flex items-baseline justify-between gap-2 px-0.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Ratings</h2>
          <p className="text-[11px] text-faint">Highest highlighted</p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
          {ratingCells.map((cell) => {
            const isBest = cell.value === bestRating && bestRating > 0;
            return (
              <div
                key={cell.label}
                className={cn(
                  "rounded-[0.85rem] border px-3 py-2.5",
                  isBest
                    ? "border-brand/50 bg-brand shadow-[inset_0_1px_0_0_rgba(255,255,255,0.35)]"
                    : "border-ink/10 bg-surface",
                )}
              >
                <p className={cn("text-[10px] font-semibold uppercase tracking-[0.12em]", isBest ? "text-ink/70" : "text-muted")}>
                  {cell.label}
                </p>
                <p className="mt-1 font-mono text-[1.35rem] font-semibold tabular-nums leading-none tracking-tight text-ink sm:text-[1.55rem]">
                  {cell.value}
                </p>
                {"note" in cell && cell.note ? (
                  <p className="mt-1 text-[10px] text-ink/55">{cell.note}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {isAdmin ? <AdminAccountCard username={data.username} canEdit={isOwner} /> : null}

      <Card className="mt-3.5 overflow-hidden rounded-[1.1rem] border border-brand/20">
        <CardHeader title="Puzzle bests" className="border-b border-ink/8" />
        <CardBody className="grid gap-3 sm:grid-cols-3">
          {data.puzzles.bestByMode.map((mode) => (
            <div key={mode.mode}>
              <p className="text-eyebrow text-muted">{mode.name}</p>
              <p className="mt-1 font-mono text-3xl font-light tabular-nums leading-none">{mode.score}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card className="mt-3.5 overflow-hidden rounded-[1.1rem] border border-brand/20">
        <CardBody className="p-3 sm:p-4">
          <Tabs defaultValue="games">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList>
                <TabsTrigger value="games" className="inline-flex items-center">
                  Computer games
                  <Badge tone="neutral" className="ml-1.5">
                    {data.games.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="puzzles" className="inline-flex items-center">
                  Puzzle runs
                  <Badge tone="neutral" className="ml-1.5">
                    {data.puzzles.recent.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="games" className="mt-4 space-y-3">
              {data.games.length === 0 ? (
                <EmptyState
                  icon={<Swords className="h-5 w-5" />}
                  title="No computer games yet"
                  description="Games against the computer will show up here with a public report."
                />
              ) : (
                <>
                  <div className="flex flex-wrap gap-1" role="group" aria-label="Filter games">
                    {(
                      [
                        ["all", "All"],
                        ["win", "Wins"],
                        ["loss", "Losses"],
                        ["draw", "Draws"],
                      ] as const
                    ).map(([value, label]) => (
                      <FilterChip
                        key={value}
                        active={gameFilter === value}
                        onClick={() => setGameFilter(value)}
                      >
                        {label}
                      </FilterChip>
                    ))}
                  </div>
                  {filteredGames.length === 0 ? (
                    <EmptyState
                      title="Nothing in this filter"
                      description="Try another result, or play another game."
                    />
                  ) : (
                    <>
                      <GamesTable
                        games={gamesPage.slice}
                        username={data.username}
                        reportFrom={`/${data.username}`}
                      />
                      <Pagination
                        page={gamesPage.page}
                        pageCount={gamesPage.pageCount}
                        total={gamesPage.total}
                        from={gamesPage.from}
                        to={gamesPage.to}
                        onPageChange={gamesPage.setPage}
                      />
                    </>
                  )}
                </>
              )}
            </TabsContent>

            <TabsContent value="puzzles" className="mt-4 space-y-3">
              {data.puzzles.recent.length === 0 ? (
                <EmptyState
                  icon={<Puzzle className="h-5 w-5" />}
                  title="No puzzles yet"
                  description="Vinirji Rush, Storm, and Jet scores will show up here."
                />
              ) : (
                <>
                  <div className="flex flex-wrap gap-1" role="group" aria-label="Filter puzzle runs">
                    <FilterChip active={puzzleFilter === "all"} onClick={() => setPuzzleFilter("all")}>
                      All
                    </FilterChip>
                    {(Object.keys(PUZZLE_MODES) as PuzzleMode[]).map((mode) => (
                      <FilterChip
                        key={mode}
                        active={puzzleFilter === mode}
                        onClick={() => setPuzzleFilter(mode)}
                      >
                        {PUZZLE_MODES[mode].name}
                      </FilterChip>
                    ))}
                  </div>
                  {filteredRuns.length === 0 ? (
                    <EmptyState
                      title="Nothing in this filter"
                      description="Try another puzzle mode."
                    />
                  ) : (
                    <>
                      <ul className="space-y-2 sm:hidden">
                        {runsPage.slice.map((run, index) => (
                          <li
                            key={`${run.createdAt}-${index}`}
                            className="surface-row flex items-center gap-3 p-3"
                          >
                            <BoardThumbnail
                              fen={run.fen}
                              className="h-12 w-12"
                              label={`${PUZZLE_MODES[run.mode]?.name ?? run.mode} run`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium">
                                {PUZZLE_MODES[run.mode]?.name ?? run.mode}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {run.solved} solved · {run.missed} missed · streak {run.bestStreak}
                              </p>
                            </div>
                            <span className="text-xs text-muted">{formatRunDate(run.createdAt)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="hidden sm:block">
                        <Table>
                          <THead>
                            <tr>
                              <TH>Mode</TH>
                              <TH className="text-right">Solved</TH>
                              <TH className="text-right">Missed</TH>
                              <TH className="text-right">Streak</TH>
                              <TH>Date</TH>
                            </tr>
                          </THead>
                          <TBody>
                            {runsPage.slice.map((run, index) => (
                              <TR key={`${run.createdAt}-${index}`}>
                                <TD>
                                  <div className="flex items-center gap-3">
                                    <BoardThumbnail
                                      fen={run.fen}
                                      className="h-12 w-12"
                                      label={`${PUZZLE_MODES[run.mode]?.name ?? run.mode} run`}
                                    />
                                    <span className="font-medium">
                                      {PUZZLE_MODES[run.mode]?.name ?? run.mode}
                                    </span>
                                  </div>
                                </TD>
                                <TD className="text-right font-mono tabular">{run.solved}</TD>
                                <TD className="text-right font-mono tabular">{run.missed}</TD>
                                <TD className="text-right font-mono tabular">{run.bestStreak}</TD>
                                <TD className="text-sm text-muted">{formatRunDate(run.createdAt)}</TD>
                              </TR>
                            ))}
                          </TBody>
                        </Table>
                      </div>
                      <Pagination
                        page={runsPage.page}
                        pageCount={runsPage.pageCount}
                        total={runsPage.total}
                        from={runsPage.from}
                        to={runsPage.to}
                        onPageChange={runsPage.setPage}
                      />
                    </>
                  )}
                </>
              )}
            </TabsContent>
          </Tabs>
        </CardBody>
      </Card>
    </Container>
  );
}
