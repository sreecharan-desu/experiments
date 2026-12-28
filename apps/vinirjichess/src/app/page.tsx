"use client";

import { useAuth } from "@/context/AuthContext";
import Landing from "@/components/Landing";
import RegistrationFlow from "@/components/RegistrationFlow";
import { AuthShell } from "@/components/auth/AuthShell";

export default function Home() {
  const { user, profile, loading } = useAuth();

  if (!loading && user && !profile) {
    return (
      <AuthShell mode="signup">
        <RegistrationFlow user={user} />
      </AuthShell>
    );
  }

  return <Landing />;
}
