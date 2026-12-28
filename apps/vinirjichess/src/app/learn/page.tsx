"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Crown, GraduationCap, Swords } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/apiClient";
import { Container, PageHeader } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody } from "@/components/ui/Card";
import { SignInCta } from "@/components/SignInCta";
import { EmptyState } from "@/components/ui/EmptyState";
import { CURRICULUM, ALL_LESSONS } from "@/lib/lessons/curriculum";
import { cn } from "@/lib/cn";

function MatesSection() {
  return (
    <section aria-labelledby="module-mates">
      <h2 id="module-mates" className="text-lg font-semibold tracking-tight text-ink">
        Mates
      </h2>
      <p className="mb-3 text-sm text-muted">
        Finishing moves. Learn them in order, then storm a timed mix.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        <li>
          <Link href="/lab/mate-in-one#learn" className="block rounded-card">
            <Card interactive className="h-full">
              <CardBody className="flex items-start gap-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-well-rose"
                  aria-hidden
                >
                  <Crown className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-tight text-ink">Mate in one</p>
                  <p className="text-sm text-muted">
                    Easy to hard, a mixed set, or a three-minute storm.
                  </p>
                </div>
              </CardBody>
            </Card>
          </Link>
        </li>
        <li>
          <Link href="/lab/mate-in-two#learn" className="block rounded-card">
            <Card interactive className="h-full">
              <CardBody className="flex items-start gap-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-well-gold"
                  aria-hidden
                >
                  <Swords className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-tight text-ink">Mate in two</p>
                  <p className="text-sm text-muted">
                    Two-move mates in file order, or a three-minute storm.
                  </p>
                </div>
              </CardBody>
            </Card>
          </Link>
        </li>
      </ul>
    </section>
  );
}

export default function LearnPage() {
  const { user, loading } = useAuth();
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    apiFetch<{ progress: { lessonId: string }[] }>("/api/lessons/progress")
      .then((data) => setDone(new Set(data.progress.map((p) => p.lessonId))))
      .catch(() => setDone(new Set()));
  }, [user]);

  if (!loading && !user) {
    return (
      <Container size="md">
        <PageHeader eyebrow="Learn" title="Lessons" />
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title="Sign in to start learning"
          description="Your progress is saved to your account."
          mascot="Come learn with me!"
          action={<SignInCta next="/learn" />}
        />
      </Container>
    );
  }

  const completedCount = ALL_LESSONS.filter((l) => done.has(l.id)).length;

  return (
    <Container size="md" className="pb-12">
      <PageHeader
        eyebrow="Learn"
        title="Lessons"
        description="Short, interactive lessons. Each visit deals a new position, so you practise the idea rather than memorise one board."
        action={
          <Badge tone="brand">
            {completedCount} / {ALL_LESSONS.length} done
          </Badge>
        }
      />

      <div className="space-y-6">
        {CURRICULUM.map((module) => (
          <div key={module.id} className="space-y-6">
            <section aria-labelledby={`module-${module.id}`}>
              <h2
                id={`module-${module.id}`}
                className="text-lg font-semibold tracking-tight text-ink"
              >
                {module.title}
              </h2>
              <p className="mb-3 text-sm text-muted">{module.description}</p>

              <ul className="grid gap-3 sm:grid-cols-2">
                {module.lessons.map((lesson) => {
                  const complete = done.has(lesson.id);
                  return (
                    <li key={lesson.id}>
                      <Link href={`/learn/${lesson.id}`} className="block rounded-card">
                        <Card interactive className="h-full">
                          <CardBody className="flex items-start gap-3">
                            <span
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                                complete ? "bg-success text-white" : "bg-brand-tint",
                              )}
                              aria-hidden
                            >
                              {complete ? (
                                <Check className="h-4 w-4" />
                              ) : (
                                <GraduationCap className="h-4 w-4" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold tracking-tight text-ink">
                                {lesson.title}
                              </p>
                              <p className="text-sm text-muted">{lesson.summary}</p>
                              <p className="mt-1 text-[11px] uppercase tracking-wide text-faint">
                                {lesson.boardSize}×{lesson.boardSize}
                              </p>
                              {complete ? (
                                <span className="sr-only">Completed</span>
                              ) : null}
                            </div>
                          </CardBody>
                        </Card>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
            {module.id === "checkmate" ? <MatesSection /> : null}
          </div>
        ))}
      </div>
    </Container>
  );
}
