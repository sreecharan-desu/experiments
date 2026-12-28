"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Check, Gamepad2, Puzzle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { useHomeStats } from "@/hooks/useHomeStats";
import { cn } from "@/lib/cn";

const GOAL_ICON = {
  game: Gamepad2,
  puzzle: Puzzle,
  lesson: BookOpen,
};

export function HomeDashboard() {
  const stats = useHomeStats();

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <Card elevation="lifted">
        <CardHeader title="Today’s plan" />
        <CardBody className="space-y-4">
          <ul className="space-y-3">
            {stats.goals.map((goal) => {
              const Icon = GOAL_ICON[goal.id as keyof typeof GOAL_ICON];
              const pct = Math.min(100, Math.round((goal.done / goal.target) * 100));
              const complete = goal.done >= goal.target;
              return (
                <li key={goal.id} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-well-gold">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{goal.label}</p>
                      <span className="text-[12px] font-bold tabular-nums text-muted">
                        {Math.min(goal.done, goal.target)}/{goal.target}
                      </span>
                    </div>
                    <span className="mt-1 block h-2 overflow-hidden rounded-pill bg-canvas">
                      <span
                        className={cn("block h-full rounded-pill", complete ? "bg-success" : "bg-brand")}
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </div>
                  {complete ? <Check className="h-4 w-4 text-success" aria-label="Done" /> : null}
                </li>
              );
            })}
          </ul>
          {stats.nextLesson ? (
            <div className="rounded-[1.25rem] bg-canvas px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Focus of the day</p>
              <p className="mt-1 text-[15px] font-semibold text-ink">{stats.nextLesson.title}</p>
              <p className="mt-0.5 text-[13px] text-muted">{stats.nextLesson.summary}</p>
            </div>
          ) : null}
          <Button asChild>
            <Link href={stats.nextGoal.href}>
              Start today’s plan
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </CardBody>
      </Card>

      <div className="space-y-4">
        <Card elevation="lifted">
          <CardHeader title="Your stats" />
          <CardBody>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
              {[
                { label: "Games this week", value: stats.gamesWeek },
                { label: "Puzzles this week", value: stats.puzzleSolvesWeek },
                { label: "Rating", value: stats.rating },
                { label: "Win streak", value: stats.streak },
              ].map((item) => (
                <li key={item.label} className="rounded-[1.15rem] bg-canvas px-3 py-3">
                  <p className="text-[11px] font-bold text-muted">{item.label}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
                    {stats.ready ? item.value.toLocaleString("en-IN") : "—"}
                  </p>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <Card elevation="lifted">
          <CardHeader
            title="Recent activity"
            action={
              <Link href="/profile" className="text-[13px] font-bold text-ink hover:underline">
                View all
              </Link>
            }
          />
          <CardBody>
            {stats.activity.length === 0 ? (
              <p className="text-sm text-muted">Play a game or a puzzle and it will show up here.</p>
            ) : (
              <ul className="space-y-2.5">
                {stats.activity.map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-bold text-ink">{item.text}</span>
                    <span className="shrink-0 text-[12px] font-bold text-muted">
                      {item.delta ? (
                        <span className={item.delta > 0 ? "text-success" : "text-danger"}>
                          {item.delta > 0 ? "+" : ""}
                          {item.delta}
                        </span>
                      ) : null}{" "}
                      {item.whenLabel}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
