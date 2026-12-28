"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { ALL_LESSONS } from "@/lib/lessons/curriculum";
import { profilePath, usernameRulesHint } from "@/lib/username";
import { Container } from "@/components/PageShell";
import RatingGraph from "@/components/RatingGraph";
import GamesTable from "@/components/GamesTable";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { NotificationSettings } from "@/components/NotificationSettings";
import { Input } from "@/components/ui/Input";
import { Skeleton, SkeletonRows } from "@/components/ui/Skeleton";
import { toast } from "sonner";
import { usePager } from "@/hooks/usePager";
import { GAMES_FETCH_CAP, GAMES_PAGE_SIZE } from "@/lib/pagination";
import { UserAvatar } from "@/components/UserAvatar";
import {
  AccountDetailsFields,
  detailsFromProfile,
} from "@/components/AccountDetailsFields";
import { viewerPhotoURL } from "@/lib/displayName";
import { AvatarPicker } from "@/components/AvatarPicker";
import { isAvatarPackSrc } from "@/lib/avatarPack";

type ProfileGameSummary = {
  gameId: string;
  opponent: string;
  myColor: "w" | "b";
  result: "win" | "loss" | "draw";
  score: string;
  moves: number;
  date: string;
  timeControl: string;
  ratingChange?: number;
  newRating?: number;
  opponentRating?: number;
  fen?: string;
};

const EMPTY_FORM = {
  username: "",
  name: "",
  age: "",
  gender: "",
  organisation: "",
  coach: "",
};

export default function ProfilePage() {
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [games, setGames] = useState<ProfileGameSummary[]>([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [training, setTraining] = useState<{
    lessonsCompleted: number;
    bestPuzzleScore: number;
    puzzleRuns: number;
  } | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFormData({
      username: profile.username ?? "",
      name: profile.name ?? "",
      ...detailsFromProfile(profile),
    });
    setSelectedAvatar(isAvatarPackSrc(profile.photoURL) ? profile.photoURL! : profile.photoURL ?? null);
  }, [profile]);

  const fetchGames = useCallback(async () => {
    if (!user) return;
    setGamesLoading(true);
    try {
      const data = await apiFetch<{ games?: ProfileGameSummary[] }>(
        `/api/profile/games?limit=${GAMES_FETCH_CAP}`,
      );
      setGames(data.games ?? []);
    } catch (err) {
      toast.error("Could not load your games", { description: errorMessage(err) });
    } finally {
      setGamesLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void fetchGames();
  }, [user, fetchGames]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    Promise.all([
      apiFetch<{ progress: unknown[] }>("/api/lessons/progress").catch(() => ({
        progress: [],
      })),
      apiFetch<{ runs: { score: number }[] }>("/api/puzzles/run").catch(() => ({ runs: [] })),
    ]).then(([lessons, puzzles]) => {
      if (cancelled) return;
      setTraining({
        lessonsCompleted: lessons.progress.length,
        puzzleRuns: puzzles.runs.length,
        bestPuzzleScore: puzzles.runs.reduce((max, r) => Math.max(max, r.score), 0),
      });
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const stats = useMemo(() => {
    const wins = games.filter((g) => g.result === "win").length;
    const total = games.length;

    let streak = 0;
    let best = 0;
    for (const game of games) {
      if (game.result === "win") {
        streak += 1;
        best = Math.max(best, streak);
      } else {
        streak = 0;
      }
    }

    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

    return {
      totalGames: total,
      winRate: total > 0 ? Math.round((wins / total) * 100) : 0,
      bestStreak: best,
      gamesThisWeek: games.filter((g) => new Date(g.date).getTime() >= weekAgo).length,
      ratingChangeThisMonth: games
        .filter((g) => new Date(g.date).getTime() >= monthAgo)
        .reduce((sum, g) => sum + (g.ratingChange ?? 0), 0),
    };
  }, [games]);

  const ratingHistory = useMemo(
    () =>
      games
        .filter((g) => g.newRating !== undefined)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map((g) => ({
          date: g.date,
          rating: g.newRating!,
          displayDate: new Date(g.date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          }),
        })),
    [games],
  );

  const gamesPage = usePager(games, GAMES_PAGE_SIZE);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiFetch("/api/profile/update", {
        method: "POST",
        body: JSON.stringify({
          username:
            formData.username.trim().toLowerCase() !== profile?.username
              ? formData.username
              : undefined,
          name: formData.name,
          age: formData.age.trim() === "" ? "" : Number(formData.age),
          gender: formData.gender,
          organisation: formData.organisation,
          coach: formData.coach,
          photoURL: selectedAvatar ?? undefined,
        }),
      });
      await refreshProfile();
      setIsEditing(false);
      toast.success("Profile updated");
    } catch (err) {
      toast.error("Could not save your profile", { description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    if (profile) {
      setFormData({
        username: profile.username ?? "",
        name: profile.name ?? "",
        ...detailsFromProfile(profile),
      });
      setSelectedAvatar(isAvatarPackSrc(profile.photoURL) ? profile.photoURL! : profile.photoURL ?? null);
    }
  };

  if (authLoading) {
    return (
      <Container size="xl" className="py-8">
        <div className="flex items-center gap-3">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-3.5 w-64" />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.25rem),1fr))] gap-1.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-control" />
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
          <Skeleton className="h-72 w-full rounded-control lg:col-span-7 xl:col-span-8" mark />
          <div className="grid gap-4 lg:col-span-5 xl:col-span-4">
            <Skeleton className="h-28 rounded-control" />
            <Skeleton className="h-28 rounded-control" />
          </div>
          <Skeleton className="h-48 w-full rounded-control lg:col-span-12" mark />
        </div>
      </Container>
    );
  }

  if (!profile) return null;

  const ratings = profile.ratings ?? { bullet: 100, blitz: 100, rapid: 100, classical: 100 };
  const bestRating = Math.max(...Object.values(ratings));
  const memberSince = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Unknown";
  const photo = viewerPhotoURL(user, profile);
  const ratingCells = [
    { label: "Bullet", value: ratings.bullet },
    { label: "Blitz", value: ratings.blitz },
    { label: "Rapid", value: ratings.rapid },
    { label: "Classical", value: ratings.classical },
    {
      label: "Puzzle",
      value: profile.puzzleRating ?? "—",
      note: training ? `${training.puzzleRuns} runs` : undefined,
    },
  ] as const;

  return (
    <Container size="xl" className="pb-12 pt-6 sm:pt-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <UserAvatar
            name={profile.username}
            photoURL={isEditing && selectedAvatar ? selectedAvatar : photo}
            size="lg"
            className="h-16 w-16 text-2xl"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h1 className="truncate text-2xl font-medium tracking-tight text-ink sm:text-3xl">
                {profile.username}
              </h1>
              {profile.role && profile.role !== "student" ? (
                <span className="rounded-control bg-brand px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink">
                  {profile.role}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-[13px] text-muted">
              <span className="break-all">{profile.email}</span>
              <span className="mx-1.5 text-faint">·</span>
              <span className="whitespace-nowrap">Joined {memberSince}</span>
            </p>
            <p className="mt-1 text-[13px]">
              <Link href={profilePath(profile.username)} className="font-mono text-xs text-muted hover:underline">
                vinirjichess.org/{profile.username}
              </Link>
            </p>
          </div>
        </div>
        <p className="text-left sm:text-right">
          <span className="block text-eyebrow text-muted">Best</span>
          <span className="font-mono text-3xl font-medium tabular-nums leading-none text-ink">
            {bestRating}
          </span>
        </p>
      </header>

      <section
        className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.25rem),1fr))] gap-1.5"
        aria-label="Ratings and activity"
      >
        {ratingCells.map((cell) => {
          const isBest = cell.value === bestRating;
          return (
            <div
              key={cell.label}
              className={
                isBest
                  ? "rounded-control bg-brand px-3 py-3"
                  : "rounded-control bg-brand/40 px-3 py-3"
              }
            >
              <p className="text-eyebrow text-ink/70">{cell.label}</p>
              <p className="mt-1.5 font-mono text-[22px] font-light tabular-nums leading-none tracking-tight sm:text-[28px]">
                {cell.value}
              </p>
              {"note" in cell && cell.note ? (
                <p className="mt-1.5 text-[11px] text-ink/60">{cell.note}</p>
              ) : null}
            </div>
          );
        })}
        {[
          { label: "Games", value: stats.totalGames },
          { label: "Win rate", value: `${stats.winRate}%` },
          { label: "Streak", value: stats.bestStreak },
          {
            label: "Month Δ",
            value:
              stats.ratingChangeThisMonth > 0
                ? `+${stats.ratingChangeThisMonth}`
                : String(stats.ratingChangeThisMonth),
          },
          { label: "This week", value: stats.gamesThisWeek },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-control border border-brand/35 bg-surface px-3 py-2.5"
          >
            <p className="text-eyebrow text-muted">{item.label}</p>
            <p className="mt-1 font-mono text-lg font-medium tabular-nums text-ink">{item.value}</p>
          </div>
        ))}
      </section>

      <div className="mt-5 grid gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
        <Card className="lg:col-span-7 xl:col-span-8">
          <CardHeader title="Rating over time" />
          <CardBody className="p-3 sm:p-4">
            {gamesLoading ? (
              <Skeleton className="h-[clamp(12rem,34dvh,22rem)] w-full" mark />
            ) : (
              <RatingGraph data={ratingHistory} />
            )}
          </CardBody>
        </Card>

        <div className="grid gap-4 lg:col-span-5 xl:col-span-4">
          <NotificationSettings />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <Card>
              <CardHeader title="Lessons" />
              <CardBody className="p-3 sm:p-4">
                {training === null ? (
                  <Skeleton className="h-6 w-48" />
                ) : (
                  <>
                    <p className="font-mono text-3xl font-light tabular-nums leading-none">
                      {training.lessonsCompleted}
                      <span className="text-base text-muted"> / {ALL_LESSONS.length}</span>
                    </p>
                    <span
                      className="mt-3 block h-1.5 w-full overflow-hidden rounded-full bg-ink/10"
                      role="img"
                      aria-label={`${Math.round((training.lessonsCompleted / ALL_LESSONS.length) * 100)} percent of lessons complete`}
                    >
                      <span
                        className="block h-full bg-ink"
                        style={{
                          width: `${(training.lessonsCompleted / ALL_LESSONS.length) * 100}%`,
                        }}
                      />
                    </span>
                    {training.bestPuzzleScore > 0 ? (
                      <p className="mt-3 text-xs text-muted">
                        Puzzle best {training.bestPuzzleScore} · {training.puzzleRuns} runs
                      </p>
                    ) : null}
                  </>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Player"
                action={
                  isEditing ? (
                    <div className="flex gap-1.5">
                      <Button variant="ghost" size="sm" onClick={handleCancel} disabled={saving}>
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleSave} loading={saving}>
                        Save
                      </Button>
                    </div>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Edit
                    </Button>
                  )
                }
              />
              <CardBody className="p-3 sm:p-4">
                {isEditing ? (
                  <div className="grid gap-3">
                    <AvatarPicker value={selectedAvatar} onChange={setSelectedAvatar} />
                    <Input
                      label="Username"
                      value={formData.username}
                      hint={`vinirjichess.org/${formData.username.trim().toLowerCase() || "username"} · ${usernameRulesHint()}`}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      autoComplete="username"
                      spellCheck={false}
                    />
                    <Input
                      label="Full name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                    <AccountDetailsFields
                      value={{
                        age: formData.age,
                        gender: formData.gender,
                        organisation: formData.organisation,
                        coach: formData.coach,
                      }}
                      onChange={(details) => setFormData({ ...formData, ...details })}
                      disabled={saving}
                    />
                  </div>
                ) : (
                  <dl className="grid min-w-0 grid-cols-1 gap-y-3 text-sm">
                    {(
                      [
                        ["Username", `@${profile.username}`],
                        ["Public page", `vinirjichess.org/${profile.username}`],
                        ["Name", profile.name],
                        ["Age", profile.age && profile.age > 0 ? String(profile.age) : ""],
                        ["Gender", profile.gender],
                        ["Chess academy", profile.organisation],
                        ["Coach", profile.coach],
                      ] as const
                    ).map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-eyebrow text-muted">{label}</dt>
                        <dd
                          className="mt-1 break-words font-medium text-ink"
                          title={value || undefined}
                        >
                          {value || "—"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </CardBody>
            </Card>
          </div>
        </div>

        <Card className="lg:col-span-12">
          <CardHeader title="Recent games" />
          <CardBody className="space-y-3 p-3 sm:p-4">
            <GamesTable games={gamesPage.slice} username={profile.username} loading={gamesLoading} />
            {!gamesLoading ? (
              <Pagination
                page={gamesPage.page}
                pageCount={gamesPage.pageCount}
                total={gamesPage.total}
                from={gamesPage.from}
                to={gamesPage.to}
                onPageChange={gamesPage.setPage}
              />
            ) : null}
          </CardBody>
        </Card>
      </div>
    </Container>
  );
}
