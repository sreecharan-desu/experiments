"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { LogIn, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { rememberPendingInvite, clearPendingInvite } from "@/lib/pendingInvite";
import { CenteredScreen } from "@/components/PageShell";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import type { TeamPreview } from "@/server/types/Team";

export default function JoinTeamPage() {
  const { code } = useParams<{ code: string }>();
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();

  const [team, setTeam] = useState<TeamPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const autoJoinStarted = useRef(false);

  const loadPreview = useCallback(async () => {
    if (!code) return;
    rememberPendingInvite(code);
    try {
      const res = await fetch(`/api/teams/invite/${code}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid invite");
      setTeam(data.team);
      setError("");
    } catch (err) {
      setTeam(null);
      setError(errorMessage(err, "That invite link is not valid."));
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  const join = useCallback(async () => {
    if (!profile || !code) {
      router.push(`/signup?next=${encodeURIComponent(`/join/${code}`)}`);
      return;
    }

    setJoining(true);
    try {
      const { team: joined, alreadyMember, alreadyPending } = await apiFetch<{
        team: { teamId: string; name: string };
        alreadyMember: boolean;
        alreadyPending: boolean;
      }>("/api/teams/join", {
        method: "POST",
        body: JSON.stringify({ inviteCode: code }),
      });
      clearPendingInvite();
      toast.success(
        alreadyMember
          ? `You are already in ${joined.name}`
          : alreadyPending
            ? `Still waiting for your coach to approve you for ${joined.name}`
            : `Asked to join ${joined.name} — waiting for your coach`,
      );
      router.replace(`/teams/${joined.teamId}`);
    } catch (err) {
      toast.error("Could not join", { description: errorMessage(err) });
      setJoining(false);
      autoJoinStarted.current = false;
    }
  }, [profile, code, router]);

  useEffect(() => {
    if (authLoading || loading || !profile || !team || autoJoinStarted.current) return;
    autoJoinStarted.current = true;
    void join();
  }, [authLoading, loading, profile, team, join]);

  if (authLoading || loading) {
    return (
      <CenteredScreen>
        <Skeleton className="h-48 w-full max-w-sm rounded-card" mark />
      </CenteredScreen>
    );
  }

  if (error || !team) {
    return (
      <CenteredScreen>
        <Card className="w-full max-w-sm" elevation="lifted">
          <CardBody className="space-y-4 text-center">
            <h1 className="text-xl font-medium tracking-tight">
              Invite not valid
            </h1>
            <p className="text-sm text-muted">
              {error || "Ask your coach for a fresh link."}
            </p>
            <Button asChild variant="secondary" className="w-full">
              <Link href={user ? "/teams" : "/login"}>Continue</Link>
            </Button>
          </CardBody>
        </Card>
      </CenteredScreen>
    );
  }

  const next = `/join/${code}`;

  if (!user) {
    return (
      <CenteredScreen>
        <Card className="w-full max-w-sm" elevation="lifted">
          <CardBody className="space-y-4 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand text-ink">
              <Users className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-eyebrow text-muted">You have been invited to</p>
              <h1 className="mt-1 text-2xl font-medium tracking-tight">
                {team.name}
              </h1>
              {team.description ? (
                <p className="mt-2 text-sm text-muted">{team.description}</p>
              ) : null}
              <p className="mt-3 text-xs text-muted">
                Run by {team.leaderUsername} · {team.memberCount}{" "}
                {team.memberCount === 1 ? "member" : "members"}
              </p>
              <p className="mt-2 text-xs text-muted">
                Your coach will need to approve you before you can enter tournaments.
              </p>
            </div>
            <div className="space-y-2">
              <Button asChild className="w-full">
                <Link href={`/signup?next=${encodeURIComponent(next)}`}>
                  <UserPlus className="h-4 w-4" aria-hidden />
                  Create account to join
                </Link>
              </Button>
              <Button asChild variant="secondary" className="w-full">
                <Link href={`/login?next=${encodeURIComponent(next)}`}>
                  <LogIn className="h-4 w-4" aria-hidden />
                  I already have an account
                </Link>
              </Button>
            </div>
          </CardBody>
        </Card>
      </CenteredScreen>
    );
  }

  if (!profile || joining) {
    return (
      <CenteredScreen>
        <Card className="w-full max-w-sm" elevation="lifted">
          <CardBody className="space-y-4 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand text-ink">
              <Users className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-eyebrow text-muted">
                {profile ? "Asking to join" : "One more step"}
              </p>
              <h1 className="mt-1 text-2xl font-medium tracking-tight">
                {team.name}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {profile
                  ? "Your coach still needs to approve you before you can enter tournaments."
                  : "Finish your profile, then we will send a join request to your coach."}
              </p>
            </div>
            {!profile ? (
              <Button asChild className="w-full">
                <Link href={`/signup?next=${encodeURIComponent(next)}`}>
                  Set up profile
                </Link>
              </Button>
            ) : (
              <Button className="w-full" loading>
                Sending request
              </Button>
            )}
          </CardBody>
        </Card>
      </CenteredScreen>
    );
  }

  return (
    <CenteredScreen>
      <Card className="w-full max-w-sm" elevation="lifted">
        <CardBody className="space-y-5 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand text-ink">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-eyebrow text-muted">You have been invited to</p>
            <h1 className="mt-1 text-2xl font-medium tracking-tight">
              {team.name}
            </h1>
          </div>
          <Button className="w-full" loading={joining} onClick={() => void join()}>
            Ask to join
          </Button>
        </CardBody>
      </Card>
    </CenteredScreen>
  );
}
