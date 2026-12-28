"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Login from "@/components/Login";
import RegistrationFlow from "@/components/RegistrationFlow";
import VerifyEmail from "@/components/VerifyEmail";
import { AuthShell } from "@/components/auth/AuthShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { safeNextPath } from "@/lib/safeNext";
import { pendingInvitePath } from "@/lib/pendingInvite";
import { isPendingSignupVerification } from "@/lib/emailVerified";

function AuthPageInner({ mode }: { mode: "login" | "signup" }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next")) ?? pendingInvitePath();

  useEffect(() => {
    if (loading || !user || !profile) return;
    router.replace(next ?? "/");
  }, [loading, user, profile, next, router]);

  if (loading) {
    return (
      <AuthShell mode={mode}>
        <Skeleton className="h-72 w-full rounded-control" mark />
      </AuthShell>
    );
  }

  if (!user) {
    return (
      <AuthShell mode={mode}>
        <Login mode={mode} />
      </AuthShell>
    );
  }

  if (isPendingSignupVerification(user, profile)) {
    return (
      <AuthShell mode="signup">
        <VerifyEmail user={user} />
      </AuthShell>
    );
  }

  if (!profile) {
    return (
      <AuthShell mode="signup">
        <RegistrationFlow user={user} redirectTo={next} />
      </AuthShell>
    );
  }

  return (
    <AuthShell mode={mode}>
      <Skeleton className="h-16 w-48 rounded-control" />
    </AuthShell>
  );
}

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  return (
    <Suspense
      fallback={
        <AuthShell mode={mode}>
          <Skeleton className="h-72 w-full rounded-control" mark />
        </AuthShell>
      }
    >
      <AuthPageInner mode={mode} />
    </Suspense>
  );
}
