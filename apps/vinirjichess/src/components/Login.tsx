"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { apiFetch } from "@/lib/apiClient";
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail } from "lucide-react";
import { auth } from "@/lib/firebase/config";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { verificationContinueUrl } from "@/lib/emailVerified";
import { AuthCard, authGhostBtn, authPrimaryBtn, authSecondaryBtn } from "./auth/AuthShell";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";

type AuthMode = "login" | "signup";
type View = AuthMode | "forgot";

const COPY: Record<View, { title: string; subtitle: string; cta: string }> = {
  login: {
    title: "Log in",
    subtitle: "Welcome back. Use email or Google.",
    cta: "Log in",
  },
  signup: {
    title: "Create account",
    subtitle: "We’ll send a confirmation link to finish signup. Check spam if it is not in your inbox.",
    cta: "Get started",
  },
  forgot: {
    title: "Reset password",
    subtitle: "We’ll email you a reset link. Check spam if it is not in your inbox.",
    cta: "Send reset link",
  },
};

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const POPUP_FALLBACK_CODES = new Set([
  "auth/popup-blocked",
  "auth/internal-error",
  "auth/cancelled-popup-request",
]);

function GoogleMark() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C40,22.659,39.862,21.35,39.611,20.083z"
      />
      <path
        fill="#FF3D00"
        d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
      />
      <path
        fill="#1976D2"
        d="M43.611,20.083L43.595,20L42,20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
      />
    </svg>
  );
}

export default function Login({ mode = "login" }: { mode?: AuthMode }) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const withNext = (href: string) =>
    next ? `${href}?next=${encodeURIComponent(next)}` : href;

  const [view, setView] = useState<View>(mode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const copy = COPY[view];
  const otherHref = view === "signup" ? withNext("/login") : withNext("/signup");

  const switchForgot = (nextView: View) => {
    setView(nextView);
    setError("");
    setMessage("");
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (view === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const url = verificationContinueUrl();
        await sendEmailVerification(cred.user, url ? { url } : undefined);
      } else if (view === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await apiFetch("/api/auth/password-reset", {
          method: "POST",
          auth: false,
          body: JSON.stringify({
            email,
            continueUrl: verificationContinueUrl(),
          }),
        });
        setMessage("Reset link sent. Check your inbox and spam folder.");
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setLoading(true);

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/popup-closed-by-user") {
        setError("Sign-in was cancelled.");
        setLoading(false);
        return;
      }
      if (POPUP_FALLBACK_CODES.has(code ?? "")) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setError(getAuthErrorMessage(redirectErr));
        }
      } else {
        setError(getAuthErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex min-h-[5.25rem] flex-col items-start justify-end">
        <h1 className="font-sans text-2xl font-medium tracking-tight text-ink sm:text-[28px]">
          {copy.title}
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{copy.subtitle}</p>
      </div>

      <AuthCard>
        <form onSubmit={handleAuth} className="space-y-3.5" noValidate>
          <Input
            type="email"
            required
            variant="account"
            label="Email"
            autoComplete="email"
            placeholder="you@example.com"
            icon={<Mail className="h-4 w-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {view !== "forgot" ? (
            <Input
              type="password"
              required
              variant="account"
              label="Password"
              autoComplete={view === "signup" ? "new-password" : "current-password"}
              placeholder="At least 6 characters"
              icon={<Lock className="h-4 w-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          ) : null}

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

          <Button type="submit" loading={loading} className={authPrimaryBtn()}>
            {copy.cta}
            {view === "signup" ? <ArrowRight className="h-3.5 w-3.5" aria-hidden /> : null}
          </Button>
        </form>

        {view !== "forgot" ? (
          <>
            <div className="my-5 flex items-center gap-3" aria-hidden>
              <span className="h-px flex-1 bg-ink/10" />
              <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                or
              </span>
              <span className="h-px flex-1 bg-ink/10" />
            </div>

            <Button
              variant="secondary"
              type="button"
              loading={loading}
              onClick={handleGoogleSignIn}
              className={authSecondaryBtn()}
            >
              <GoogleMark />
              Continue with Google
            </Button>
          </>
        ) : null}

        <div className="mt-5 flex flex-col gap-2.5 border-t border-ink/10 pt-4">
          {view === "forgot" ? (
            <button type="button" onClick={() => switchForgot(mode)} className={authGhostBtn()}>
              Back to {mode === "signup" ? "sign up" : "log in"}
            </button>
          ) : (
            <>
              <p className="text-[13px] text-muted">
                {view === "signup" ? "Already have an account?" : "New here?"}{" "}
                <Link
                  href={otherHref}
                  className="font-medium text-ink underline decoration-brand underline-offset-4 hover:decoration-ink"
                >
                  {view === "signup" ? "Log in" : "Create an account"}
                </Link>
              </p>
              <button type="button" onClick={() => switchForgot("forgot")} className={authGhostBtn()}>
                Forgot your password?
              </button>
            </>
          )}
        </div>
      </AuthCard>

      <p className="mt-6 max-w-sm text-[12px] leading-relaxed text-faint">
        Your games stay in your private account. We never sell your data.
      </p>
    </div>
  );
}
