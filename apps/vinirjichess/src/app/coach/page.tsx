"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trophy, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { Container, PageHeader } from "@/components/PageShell";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Team, TeamRole } from "@/server/types/Team";

type Membership = { team: Team; role: TeamRole };

export default function CoachPage() {
  const { user, profile, loading } = useAuth();
  const [teams, setTeams] = useState<Membership[] | null>(null);
  const [error, setError] = useState("");
  const role = profile?.role ?? "student";

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiFetch<{ teams: Membership[] }>("/api/teams")
      .then((data) => {
        if (cancelled) return;
        setTeams(data.teams ?? []);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(errorMessage(err, "Could not load teams."));
        setTeams([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!loading && role === "student") {
    return (
      <Container size="md">
        <PageHeader eyebrow="Coach" title="Coach dashboard" />
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Coaches only"
          description="Ask an administrator to give your account coach or teacher access."
        />
      </Container>
    );
  }

  const leading = (teams ?? []).filter((m) => m.role === "leader");

  return (
    <Container size="lg" className="space-y-8 pb-12">
      <PageHeader
        eyebrow="Coach"
        title="Teams and tournaments"
        description="Create teams, invite students, and run Swiss tournaments. Player listing and promotions stay with admins."
        action={
          role === "admin" ? (
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin">Player directory</Link>
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader
          eyebrow="Teams"
          title="Your teams"
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href="/teams">
                All teams
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Button>
          }
        />
        <CardBody className="space-y-3">
          {teams === null ? (
            <Skeleton className="h-24 rounded-card" />
          ) : error ? (
            <EmptyState title="Could not load teams" description={error} />
          ) : leading.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-5 w-5" />}
              title="No teams yet"
              description="Create a team, share the invite, then run a tournament inside it."
              action={
                <Button asChild size="sm">
                  <Link href="/teams">Go to Teams</Link>
                </Button>
              }
            />
          ) : (
            leading.map(({ team, role: teamRole }) => (
              <Link
                key={team.teamId}
                href={`/teams/${team.teamId}`}
                className="surface-row surface-row-hover flex items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium tracking-tight">{team.name}</p>
                  <p className="text-xs text-muted">
                    You are the {teamRole} · roster, games, and tournaments
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
              </Link>
            ))
          )}
        </CardBody>
      </Card>
    </Container>
  );
}
