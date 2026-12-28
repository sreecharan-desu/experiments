"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/apiClient";
import { ALL_LESSONS } from "@/lib/lessons/curriculum";
import type { ProfileGameSummary } from "@/app/api/profile/games/route";
import type { PuzzleRun } from "@/server/types/Puzzle";
import type { LessonProgress } from "@/server/repository/LessonRepository";
import { GAMES_FETCH_CAP } from "@/lib/pagination";

export type ActivityItem = {
  id: string;
  text: string;
  when: string;
  delta?: number;
};

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek() {
  const d = startOfToday();
  const day = d.getDay();
  const mondayOffset = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - mondayOffset);
  return d;
}

function isoDay(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function inRange(iso: string, from: Date) {
  const t = new Date(iso).getTime();
  return Number.isFinite(t) && t >= from.getTime();
}

function relativeWhen(iso: string) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "";
  const mins = Math.max(0, Math.round((Date.now() - t) / 60_000));
  if (mins < 60) return `${mins || 1}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

export function useHomeStats() {
  const { user, profile } = useAuth();
  const [games, setGames] = useState<ProfileGameSummary[]>([]);
  const [runs, setRuns] = useState<PuzzleRun[]>([]);
  const [lessons, setLessons] = useState<LessonProgress[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user || !profile) {
      setReady(false);
      return;
    }
    let cancelled = false;
    Promise.all([
      apiFetch<{ games: ProfileGameSummary[] }>(`/api/profile/games?limit=${GAMES_FETCH_CAP}`),
      apiFetch<{ runs: PuzzleRun[] }>("/api/puzzles/run"),
      apiFetch<{ progress: LessonProgress[] }>("/api/lessons/progress"),
    ])
      .then(([g, p, l]) => {
        if (cancelled) return;
        setGames(g.games ?? []);
        setRuns(p.runs ?? []);
        setLessons(l.progress ?? []);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user, profile]);

  return useMemo(() => {
    const today = isoDay(new Date());
    const weekFrom = startOfWeek();
    const gamesToday = games.filter((g) => g.date === today).length;
    const gamesWeek = games.filter((g) => g.date >= isoDay(weekFrom)).length;
    const puzzleSolvesToday = runs
      .filter((r) => inRange(r.createdAt, startOfToday()))
      .reduce((sum, r) => sum + (r.solved || 0), 0);
    const puzzleSolvesWeek = runs
      .filter((r) => inRange(r.createdAt, weekFrom))
      .reduce((sum, r) => sum + (r.solved || 0), 0);
    const runsToday = runs.filter((r) => inRange(r.createdAt, startOfToday())).length;
    const lessonsToday = lessons.filter((l) => inRange(l.completedAt, startOfToday())).length;
    const done = new Set(lessons.map((l) => l.lessonId));
    const nextLesson = ALL_LESSONS.find((l) => !done.has(l.id)) ?? ALL_LESSONS[0];

    let streak = 0;
    for (const game of games) {
      if (game.result === "win") streak += 1;
      else break;
    }

    const ratings = profile?.ratings;
    const rating = ratings
      ? Math.max(ratings.rapid, ratings.blitz, ratings.bullet, ratings.classical)
      : 0;

    const activity: ActivityItem[] = [];
    for (const game of games.slice(0, 8)) {
      const when = game.date ? `${game.date}T12:00:00` : "";
      activity.push({
        id: `g-${game.gameId}`,
        text:
          game.result === "win"
            ? "You won a game"
            : game.result === "loss"
              ? "You played a game"
              : "You drew a game",
        when,
        delta: game.ratingChange,
      });
    }
    for (const run of runs.slice(0, 8)) {
      activity.push({
        id: `p-${run.runId}`,
        text: `Puzzle ${run.mode}: ${run.solved} solved`,
        when: run.createdAt,
        delta: run.ratingAfter - run.ratingBefore,
      });
    }
    for (const lesson of lessons.slice(0, 8)) {
      const title = ALL_LESSONS.find((l) => l.id === lesson.lessonId)?.title ?? "a lesson";
      activity.push({
        id: `l-${lesson.lessonId}-${lesson.completedAt}`,
        text: `Finished “${title}”`,
        when: lesson.completedAt,
      });
    }
    activity.sort((a, b) => (a.when < b.when ? 1 : -1));

    const goals = [
      { id: "game", label: "Play a game", href: "/play/computer", done: gamesToday, target: 1 },
      { id: "puzzle", label: "Finish a puzzle run", href: "/puzzles", done: Math.min(runsToday, 1), target: 1 },
      { id: "lesson", label: "Complete a lesson", href: nextLesson ? `/learn/${nextLesson.id}` : "/learn", done: Math.min(lessonsToday, 1), target: 1 },
    ];
    const nextGoal = goals.find((g) => g.done < g.target) ?? goals[0];

    return {
      ready,
      gamesToday,
      gamesWeek,
      puzzleSolvesToday,
      puzzleSolvesWeek,
      runsToday,
      lessonsToday,
      rating,
      streak,
      nextLesson,
      goals,
      nextGoal,
      activity: activity.slice(0, 4).map((item) => ({
        ...item,
        whenLabel: relativeWhen(item.when),
      })),
    };
  }, [games, runs, lessons, profile, ready]);
}
