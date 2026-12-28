"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/config";
import { resolveRedirectResult } from "@/lib/firebase/redirect";
import { UserProfile } from "@/server/types/User";
import { useRouter } from "next/navigation";
import { PresenceBeacon } from "@/components/PresenceBeacon";
import { LiveGameWatcher } from "@/components/LiveGameWatcher";
import { ChallengeToastWatcher } from "@/components/ChallengeToastWatcher";
import { DEMO_PROFILE, DEMO_TOKEN, isDemoNoAuth } from "@/lib/demoMode";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  emailVerified: boolean;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  /** Reload Firebase user and profile after they click the email link. */
  refreshAuth: () => Promise<boolean>;
  demoMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function demoUser(): User {
  return {
    uid: DEMO_PROFILE.uid,
    email: DEMO_PROFILE.email,
    emailVerified: true,
    displayName: DEMO_PROFILE.name,
    getIdToken: async () => DEMO_TOKEN,
    reload: async () => undefined,
  } as unknown as User;
}

async function fetchProfile(firebaseUser: User): Promise<UserProfile | null> {
  try {
    const token = await firebaseUser.getIdToken();
    const res = await fetch("/api/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.profile ?? null;
  } catch (err) {
    console.error("Profile sync error:", err);
    return null;
  }
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const demoMode = isDemoNoAuth();
  const [user, setUser] = useState<User | null>(demoMode ? demoUser() : null);
  const [profile, setProfile] = useState<UserProfile | null>(
    demoMode ? (DEMO_PROFILE as unknown as UserProfile) : null,
  );
  const [loading, setLoading] = useState(!demoMode);
  const [emailVerified, setEmailVerified] = useState(demoMode);
  const router = useRouter();

  const logout = useCallback(async () => {
    if (demoMode) {
      router.push("/");
      return;
    }
    if (auth) await signOut(auth);
    setProfile(null);
    setUser(null);
    setEmailVerified(false);
    router.push("/");
  }, [router, demoMode]);

  const refreshProfile = useCallback(async () => {
    if (demoMode) {
      setProfile(DEMO_PROFILE as unknown as UserProfile);
      return DEMO_PROFILE as unknown as UserProfile;
    }
    const current = auth?.currentUser;
    if (!current) return null;
    const next = await fetchProfile(current);
    setProfile(next);
    return next;
  }, [demoMode]);

  const refreshAuth = useCallback(async () => {
    if (demoMode) return true;
    const current = auth?.currentUser;
    if (!current) return false;
    await current.reload();
    const fresh = auth?.currentUser;
    if (!fresh) return false;
    await fresh.getIdToken(true);
    setUser(fresh);
    setEmailVerified(fresh.emailVerified);
    const nextProfile = await fetchProfile(fresh);
    setProfile(nextProfile);
    return fresh.emailVerified || Boolean(nextProfile);
  }, [demoMode]);

  useEffect(() => {
    if (demoMode) {
      setLoading(false);
      return;
    }
    if (!auth) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    let profileEpoch = 0;

    void resolveRedirectResult().catch(() => undefined);

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      const epoch = ++profileEpoch;
      setUser(firebaseUser);
      setEmailVerified(Boolean(firebaseUser?.emailVerified));
      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }
      const next = await fetchProfile(firebaseUser);
      if (cancelled || epoch !== profileEpoch) return;
      setProfile(next);
      setLoading(false);
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [demoMode]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        emailVerified,
        logout,
        refreshProfile,
        refreshAuth,
        demoMode,
      }}
    >
      {children}
      {!demoMode && user ? (
        <>
          <PresenceBeacon />
          <LiveGameWatcher />
          <ChallengeToastWatcher />
        </>
      ) : null}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
