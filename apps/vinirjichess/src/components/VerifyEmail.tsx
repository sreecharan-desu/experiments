"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { sendEmailVerification } from "firebase/auth";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { verificationContinueUrl } from "@/lib/emailVerified";
import { useAuth } from "@/context/AuthContext";
import { AuthCard, authGhostBtn, authPrimaryBtn, authSecondaryBtn } from "./auth/AuthShell";
import { Button } from "./ui/Button";

export default function VerifyEmail({ user }: { user: User }) {
  const { refreshAuth, logout } = useAuth();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  const resend = useCallback(async () => {
    setError("");
    setMessage("");
    setSending(true);
    try {
      const url = verificationContinueUrl();
      await sendEmailVerification(user, url ? { url } : undefined);
      setMessage("Verification email sent. Check your inbox (and spam).");
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSending(false);
    }
  }, [user]);

  const checkVerified = useCallback(async () => {
    setError("");
    setChecking(true);
    try {
      const verified = await refreshAuth();
      if (!verified) {
        setMessage("Not verified yet. Open the link in your email, then try again.");
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setChecking(false);
    }
  }, [refreshAuth]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshAuth();
    }, 5000);
    return () => window.clearInterval(id);
  }, [refreshAuth]);

  return (
    <div>
      <div className="mb-7">
        <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-control bg-ink text-brand">
          <Mail className="h-5 w-5" aria-hidden />
        </span>
        <h1 className="font-sans text-[28px] font-medium tracking-tight text-ink">
          Verify email
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Confirm{" "}
          <span className="font-medium text-ink">{user.email ?? "your inbox"}</span> to
          finish creating your account. Check spam if the email is not in your inbox.
        </p>
      </div>

      <AuthCard className="space-y-3">
        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-control border border-[#be123c]/20 bg-[#fff1f2] px-3 py-2.5 text-[12px] font-medium text-[#be123c]"
          >
            <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        ) : null}

        {message ? (
          <p
            role="status"
            className="flex items-start gap-2 rounded-control border border-[#15803d]/20 bg-[#f0fdf4] px-3 py-2.5 text-[12px] font-medium text-[#15803d]"
          >
            <CheckCircle2 className="mt-px h-4 w-4 shrink-0" aria-hidden />
            {message}
          </p>
        ) : null}

        <Button loading={checking} onClick={() => void checkVerified()} className={authPrimaryBtn()}>
          I have verified
        </Button>
        <Button
          variant="secondary"
          loading={sending}
          onClick={() => void resend()}
          className={authSecondaryBtn()}
        >
          Resend email
        </Button>
        <button type="button" onClick={() => void logout()} className={`w-full pt-1 ${authGhostBtn()}`}>
          Use a different account
        </button>
      </AuthCard>
    </div>
  );
}
