"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Database, Sparkles, Crown } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { auth } from "@/lib/firebase/config";
import { buildExportPgn, downloadPgn, joinPgns, type PgnGame } from "@/lib/pgnExport";
import { finalFenFromStored } from "@/lib/gameFen";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { BoardThumbnail } from "@/components/chess/BoardThumbnail";
import { PlayerLink } from "@/components/PlayerLink";
import { UserAvatar } from "@/components/UserAvatar";
import type { TeamDatabaseGame, TeamDatabaseMember } from "@/server/types/TeamDatabase";
import { cn } from "@/lib/cn";

type Page<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
};

type DatabaseLite = {
  exportedAt: string;
  lessonsTotal: number;
  team: { teamId: string; name: string; description?: string };
  members: Page<TeamDatabaseMember>;
  games: Page<TeamDatabaseGame>;
  tournamentCount: number;
};

const MEMBERS_PAGE_SIZE = 24;
const GAMES_PAGE_SIZE = 12;

function relativeTime(iso: string | null) {
  if (!iso) return "—";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function lastActivity(row: TeamDatabaseMember) {
  return (
    [
      row.profile?.lastActiveAt,
      ...row.lessons.map((l) => l.completedAt),
      ...row.puzzleRuns.map((r) => r.createdAt),
      ...row.games.map((g) => g.createdAt),
    ]
      .filter((v): v is string => Boolean(v))
      .sort()
      .at(-1) ?? null
  );
}

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function resultLabel(game: TeamDatabaseGame) {
  if (game.result?.result === "white") return "1–0";
  if (game.result?.result === "black") return "0–1";
  if (game.result?.result === "draw") return "½–½";
  return game.status ?? "—";
}

function resultTone(game: TeamDatabaseGame): "success" | "danger" | "warning" | "neutral" {
  if (game.result?.result === "white" || game.result?.result === "black") return "success";
  if (game.result?.result === "draw") return "warning";
  return "neutral";
}

function canBuildPgn(game: TeamDatabaseGame) {
  return Boolean(game.pgn || game.sans?.length);
}

function toPgnGame(game: TeamDatabaseGame): PgnGame {
  return {
    gameId: game.gameId,
    pgn: game.pgn,
    sans: game.sans,
    white: game.white,
    black: game.black,
    result: game.result,
    createdAt: game.createdAt,
    timeControl: game.timeControl,
    tournamentId: game.tournamentId,
  };
}

function slug(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "team"
  );
}

function pageFrom(page: Page<unknown>) {
  if (!page.total) return 0;
  return (page.page - 1) * page.pageSize + 1;
}

function pageTo(page: Page<unknown>) {
  return Math.min(page.page * page.pageSize, page.total);
}

function ExportSeg({
  onJson,
  onCsv,
  onPgn,
  pgnDisabled,
  csvDisabled,
}: {
  onJson: () => void;
  onCsv: () => void;
  onPgn: () => void;
  pgnDisabled?: boolean;
  csvDisabled?: boolean;
}) {
  return (
    <div className="inline-flex overflow-hidden rounded-pill border border-ink/12 bg-canvas p-0.5">
      {[
        { label: "JSON", onClick: onJson, disabled: false },
        { label: "CSV", onClick: onCsv, disabled: Boolean(csvDisabled) },
        { label: "PGN", onClick: onPgn, disabled: Boolean(pgnDisabled) },
      ].map((b) => (
        <button
          key={b.label}
          type="button"
          disabled={b.disabled}
          onClick={b.onClick}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-pill px-2.5 text-[11px] font-semibold text-ink transition-colors",
            "hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40",
          )}
        >
          <Download className="h-3 w-3 text-muted" aria-hidden />
          {b.label}
        </button>
      ))}
    </div>
  );
}

export function TeamDatabasePanel({ teamId, teamName }: { teamId: string; teamName: string }) {
  const [data, setData] = useState<DatabaseLite | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [membersPage, setMembersPage] = useState(1);
  const [gamesPage, setGamesPage] = useState(1);

  const load = useCallback(
    async (mPage: number, gPage: number) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          membersPage: String(mPage),
          membersPageSize: String(MEMBERS_PAGE_SIZE),
          gamesPage: String(gPage),
          gamesPageSize: String(GAMES_PAGE_SIZE),
        });
        const next = await apiFetch<DatabaseLite>(`/api/teams/${teamId}/database?${qs}`);
        setData(next);
        setError("");
      } catch (err) {
        setError(errorMessage(err, "Could not load the team database."));
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [teamId],
  );

  useEffect(() => {
    void load(membersPage, gamesPage);
  }, [load, membersPage, gamesPage]);

  const fileBase = useMemo(() => `vinirji-${slug(teamName)}-database`, [teamName]);
  const fromTeam = `/teams/${teamId}`;
  const exportable = (data?.games.items ?? []).filter(canBuildPgn);

  const downloadJson = async () => {
    const user = auth.currentUser;
    if (!user) return;
    const res = await fetch(`/api/teams/${teamId}/database?download=1`, {
      headers: { Authorization: `Bearer ${await user.getIdToken()}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileBase}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCsv = () => {
    if (!data) return;
    const header = [
      "username",
      "name",
      "email",
      "role",
      "rapid",
      "puzzleRating",
      "lessonsCompleted",
      "puzzleRuns",
      "gamesPlayed",
      "lastActivity",
    ];
    const lines = [header.join(",")];
    for (const row of data.members.items) {
      const p = row.profile;
      lines.push(
        [
          row.member.username,
          p?.name ?? "",
          p?.email ?? "",
          row.member.role,
          p?.ratings.rapid ?? "",
          p?.puzzleRating ?? "",
          row.lessons.length,
          row.puzzleRuns.length,
          row.games.length,
          lastActivity(row) ?? "",
        ]
          .map((v) => csvEscape(String(v)))
          .join(","),
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileBase}-page.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Players — dense standings table */}
      <Card>
        <CardHeader
          title="Players"
          eyebrow={data ? `${data.members.total} records` : "Records"}
          action={
            <ExportSeg
              onJson={() => void downloadJson()}
              onCsv={downloadCsv}
              onPgn={() =>
                downloadPgn(joinPgns(exportable.map(toPgnGame)), `${fileBase}-page.pgn`)
              }
              csvDisabled={!data}
              pgnDisabled={!exportable.length}
            />
          }
        />

        {loading && !data ? (
          <div className="space-y-1 p-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-9 rounded-control" mark />
            ))}
          </div>
        ) : error ? (
          <div className="p-4">
            <EmptyState
              icon={<Database className="h-5 w-5" />}
              title="Could not load the database"
              description={error}
            />
          </div>
        ) : !data || data.members.total === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Database className="h-5 w-5" />}
              title="No records yet"
              description="Members appear here once they join."
            />
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1.4fr)_5.5rem_5.5rem_4.5rem] gap-2 border-b border-ink/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted sm:grid">
              <span>Player</span>
              <span className="text-right">Rapid</span>
              <span className="text-right">Puzzle</span>
              <span className="text-right">Active</span>
            </div>
            <ul>
              {data.members.items.map((row) => {
                const p = row.profile;
                const label = p?.name || row.member.username;
                return (
                  <li
                    key={row.member.userId}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-ink/10 px-4 py-2.5 transition-colors last:border-b-0 hover:bg-canvas/70 sm:grid-cols-[minmax(0,1.4fr)_5.5rem_5.5rem_4.5rem] sm:gap-2"
                    title={p?.email || undefined}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <UserAvatar name={label} photoURL={p?.photoURL} size="xs" className="h-8 w-8" />
                      <div className="min-w-0">
                        <p className="flex min-w-0 items-center gap-1 truncate text-[13px] font-semibold text-ink">
                          <PlayerLink
                            username={row.member.username}
                            name={p?.name}
                            className="truncate font-semibold"
                          />
                          {row.member.role === "leader" ? (
                            <Crown className="h-3.5 w-3.5 shrink-0 text-brand" aria-label="Coach" />
                          ) : null}
                          {p?.isBot ? (
                            <Badge tone="neutral" className="px-1 py-0 text-[9px]">
                              Bot
                            </Badge>
                          ) : null}
                        </p>
                        <p className="truncate text-[11px] text-muted">@{row.member.username}</p>
                      </div>
                    </div>
                    <p className="text-right font-mono text-[13px] font-bold tabular-nums text-ink sm:text-[13px]">
                      {p?.ratings.rapid ?? "—"}
                      <span className="ml-1 text-[9px] font-bold uppercase tracking-wide text-muted sm:hidden">
                        rapid
                      </span>
                    </p>
                    <p className="hidden text-right font-mono text-[13px] font-bold tabular-nums text-ink sm:block">
                      {p?.puzzleRating ?? "—"}
                    </p>
                    <p className="hidden text-right text-[11px] font-semibold text-muted sm:block">
                      {relativeTime(lastActivity(row))}
                    </p>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-ink/10 px-3 py-2">
              <Pagination
                page={data.members.page}
                pageCount={data.members.pageCount}
                total={data.members.total}
                from={pageFrom(data.members)}
                to={pageTo(data.members)}
                onPageChange={setMembersPage}
              />
            </div>
          </>
        )}
      </Card>

      {/* Recent games — tile grid */}
      {data && data.games.total > 0 ? (
        <Card>
          <CardHeader title="Recent games" eyebrow={`${data.games.total} played`} />
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
            {data.games.items.map((game) => {
              const fen = finalFenFromStored({
                fen: game.fen,
                pgn: game.pgn,
                sans: game.sans,
              });
              const moves = game.moves ?? game.sans?.length ?? 0;
              const date = game.createdAt
                ? new Date(game.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })
                : "—";
              const whiteName = game.white?.name || "White";
              const blackName = game.black?.name || "Black";
              return (
                <div
                  key={game.gameId}
                  className="group flex flex-col overflow-hidden rounded-card border border-ink/10 bg-canvas transition-shadow hover:border-brand/30 hover:shadow-md"
                >
                  {/* Board thumbnail — links to review */}
                  <Link
                    href={`/play/computer/report/${game.gameId}?from=${encodeURIComponent(fromTeam)}`}
                    className="relative block aspect-square w-full overflow-hidden bg-ink/5"
                  >
                    <BoardThumbnail
                      fen={fen}
                      className="h-full w-full rounded-none border-0 shadow-none"
                      label={`${whiteName} vs ${blackName}`}
                    />
                  </Link>

                  {/* Info */}
                  <div className="flex flex-1 flex-col gap-1 px-2.5 py-2">
                    {/* Result + date */}
                    <div className="flex items-center justify-between gap-1">
                      <Badge tone={resultTone(game)} className="px-1.5 py-0 text-[10px]">
                        {resultLabel(game)}
                      </Badge>
                      <span className="text-[10px] tabular-nums text-faint">{date}</span>
                    </div>

                    {/* Players */}
                    <p className="truncate text-xs font-bold text-ink leading-snug">{whiteName}</p>
                    <p className="truncate text-xs text-muted leading-snug">vs {blackName}</p>

                    {/* Meta + actions */}
                    <div className="mt-auto flex items-center justify-between gap-1 pt-1.5">
                      <span className="text-[10px] tabular-nums text-faint">{moves}m</span>
                      <div className="flex items-center gap-0.5">
                        <Button asChild size="sm" variant="ghost" className="h-7 px-1.5">
                          <Link href={`/play/computer/report/${game.gameId}?from=${encodeURIComponent(fromTeam)}`}>
                            <Sparkles className="h-3.5 w-3.5" aria-hidden />
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-1.5"
                          disabled={!canBuildPgn(game)}
                          onClick={() =>
                            downloadPgn(buildExportPgn(toPgnGame(game)), `vinirji-${game.gameId}.pgn`)
                          }
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-ink/10 px-3 py-2">
            <Pagination
              page={data.games.page}
              pageCount={data.games.pageCount}
              total={data.games.total}
              from={pageFrom(data.games)}
              to={pageTo(data.games)}
              onPageChange={setGamesPage}
            />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
