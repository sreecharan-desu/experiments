"use client";

import { usePathname } from "next/navigation";
import Navbar, { MobileTabBar } from "./Navbar";
import VerifyEmail from "./VerifyEmail";
import RegistrationFlow from "./RegistrationFlow";
import { AuthShell } from "./auth/AuthShell";
import { cn } from "../lib/cn";
import { useAuth } from "../context/AuthContext";
import { isPendingSignupVerification } from "@/lib/emailVerified";
import { PushPrompt } from "./PushPrompt";
import { FeedbackWidget } from "./FeedbackWidget";

export default function LayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, profile, emailVerified, loading } = useAuth();
  const inGame = Boolean(
    pathname &&
      (/^\/play\/computer(\/|$)/.test(pathname) ||
        /^\/play\/analysis/.test(pathname) ||
        /^\/play\/(pawn-race|mini-4x8|mini-5x8)/.test(pathname) ||
        /^\/play\/live\//.test(pathname) ||
        /^\/puzzles\/(rush|storm|jet|daily)/.test(pathname) ||
        /^\/learn\/.+/.test(pathname) ||
        /^\/lab\/(coordinates|mate-in-one|mate-in-two|vinirji-storm)/.test(pathname)),
  );
  const isAuthRoute = pathname === "/login" || pathname === "/signup";
  const pendingSignupVerification = isPendingSignupVerification(user, profile);
  const finishingProfile = Boolean(!loading && user && !profile);
  const showMobileTabs = Boolean(user && (emailVerified || profile)) && !inGame && !isAuthRoute && !finishingProfile;
  const showNav = !isAuthRoute && !pendingSignupVerification && !finishingProfile;

  if (!loading && pendingSignupVerification && user) {
    return (
      <main id="main">
        <AuthShell mode="signup">
          <VerifyEmail user={user} />
        </AuthShell>
      </main>
    );
  }

  if (!loading && user && !profile && !isAuthRoute) {
    return (
      <main id="main">
        <AuthShell mode="signup">
          <RegistrationFlow user={user} />
        </AuthShell>
      </main>
    );
  }

  return (
    <>
      {showNav ? <Navbar /> : null}
      <main
        id="main"
        className={cn(
          "min-w-0 overflow-x-hidden",
          !showNav
            ? ""
            : showMobileTabs
              ? "pb-[var(--tab-h)] pt-[var(--nav-h)] lg:pb-0"
              : "min-h-dvh pt-[var(--nav-h)]",
        )}
      >
        {showNav ? <PushPrompt /> : null}
        {children}
      </main>
      {showNav ? <FeedbackWidget raisedForTabs={showMobileTabs} /> : null}
      {showMobileTabs ? <MobileTabBar /> : null}
    </>
  );
}
