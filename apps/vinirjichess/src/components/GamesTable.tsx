"use client";

import Link from "next/link";
import { Swords } from "lucide-react";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { EmptyState } from "./ui/EmptyState";
import { SkeletonRows } from "./ui/Skeleton";
import { Table, TBody, TD, TH, THead, TR } from "./ui/Table";
import { BoardThumbnail } from "./chess/BoardThumbnail";
import { cn } from "../lib/cn";

type GameTableEntry = {
  gameId: string;
  opponent: string;
  myColor: "w" | "b";
  result: "win" | "loss" | "draw";
  score: string;
  moves: number;
  date: string;
  timeControl: string;
  ratingChange?: number;
  accuracy?: number;
  opponentRating?: number;
  fen?: string;
};

type GamesTableProps = {
  games: GameTableEntry[];
  username?: string;
  loading?: boolean;
  reportFrom?: string;
};

const RESULT_TONE = {
  win: "success",
  loss: "danger",
  draw: "neutral",
} as const;

function reportHref(gameId: string, reportFrom?: string) {
  return reportFrom
    ? `/play/computer/report/${gameId}?from=${encodeURIComponent(reportFrom)}`
    : `/play/computer/report/${gameId}`;
}

function formatDate(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function RatingDelta({ value }: { value?: number }) {
  if (value === undefined) return <span className="text-faint">—</span>;
  return (
    <span
      className={cn(
        "font-mono text-sm font-bold tabular",
        value > 0 ? "text-success" : value < 0 ? "text-danger" : "text-muted",
      )}
    >
      {value > 0 ? "+" : ""}
      {value}
    </span>
  );
}

export default function GamesTable({ games, username, loading, reportFrom }: GamesTableProps) {
  if (loading) {
    return <SkeletonRows rows={5} cols={5} />;
  }

  if (games.length === 0) {
    return (
      <EmptyState
        icon={<Swords className="h-5 w-5" />}
        title="No games yet"
        description="Play your first game and it will show up here with a full report."
        action={
          <Button asChild size="sm">
            <Link href="/play/computer">Play the computer</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      {/* Cards on small screens: a 6-column table is unreadable on a phone. */}
      <ul className="space-y-2 sm:hidden">
        {games.map((g) => (
          <li key={g.gameId}>
            <Link
              href={reportHref(g.gameId, reportFrom)}
              className="surface-row surface-row-hover flex items-center gap-3 p-3"
            >
              <BoardThumbnail
                fen={g.fen}
                flipped={g.myColor === "b"}
                className="h-12 w-12"
                label={`${g.result} vs ${g.opponent}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold">
                    vs {g.opponent}
                  </span>
                  <Badge tone={RESULT_TONE[g.result]}>{g.result}</Badge>
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-xs text-muted">
                  <span>{g.timeControl}</span>
                  <span>{g.moves} moves</span>
                  <RatingDelta value={g.ratingChange} />
                  <span className="ml-auto">{formatDate(g.date)}</span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden sm:block">
        <Table>
          <THead>
            <tr>
              <TH>Game</TH>
              <TH>Result</TH>
              <TH className="text-right">Moves</TH>
              <TH className="text-right">Rating</TH>
              <TH>Date</TH>
              <TH>
                <span className="sr-only">Actions</span>
              </TH>
            </tr>
          </THead>
          <TBody>
            {games.map((g) => (
              <TR key={g.gameId}>
                <TD>
                  <Link
                    href={reportHref(g.gameId, reportFrom)}
                    className="flex items-center gap-3 rounded-control outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ink"
                  >
                    <BoardThumbnail
                      fen={g.fen}
                      flipped={g.myColor === "b"}
                      className="h-14 w-14"
                      label={`${g.result} vs ${g.opponent}`}
                    />
                    <div className="min-w-0">
                      <p className="text-eyebrow text-faint">{g.timeControl}</p>
                      <p className="font-semibold">
                        {g.myColor === "w" ? username : g.opponent} vs{" "}
                        {g.myColor === "b" ? username : g.opponent}
                      </p>
                    </div>
                  </Link>
                </TD>
                <TD>
                  <div className="flex items-center gap-2">
                    <Badge tone={RESULT_TONE[g.result]}>{g.result}</Badge>
                    <span className="font-mono text-xs tabular text-muted">{g.score}</span>
                  </div>
                </TD>
                <TD className="text-right font-mono tabular">{g.moves}</TD>
                <TD className="text-right">
                  <RatingDelta value={g.ratingChange} />
                </TD>
                <TD className="whitespace-nowrap text-xs text-muted">{formatDate(g.date)}</TD>
                <TD className="text-right">
                  <Button asChild variant="outline" size="sm">
                    <Link href={reportHref(g.gameId, reportFrom)}>Report</Link>
                  </Button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
    </>
  );
}
