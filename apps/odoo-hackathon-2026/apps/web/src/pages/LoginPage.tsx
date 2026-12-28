import { FormEvent, useEffect, useState } from "react";
import { Navigate, useLocation, Link } from "react-router-dom";
import { Spinner } from "../components/ui";
import * as validators from "../lib/validators";
import { useAuth } from "../hooks/useAuth";
import { canAccessRoute, getHomeRoute } from "../lib/rbac";
import { ROUTES } from "../types";
import { DEMO_ACCOUNTS, DEMO_MODE, DEMO_PASSWORD } from "../constants";
import "../components/layout/shell.css";
import "../styles/login.css";

type LocationState = {
  from?: string;
};

const MailIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
    <rect width="20" height="16" x="2" y="4" rx="2"></rect>
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
  </svg>
);

const LockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
  </svg>
);

const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5, cursor: "pointer" }}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const requested = (location.state as LocationState | null)?.from;
  const home = getHomeRoute(user);
  const redirectTo =
    user && requested && canAccessRoute(user, requested) ? requested : home;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  if (loading) {
    return (
      <div style={{ background: "var(--color-bg)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Spinner />
      </div>
    );
  }

  if (user) {
    return <Navigate to={redirectTo || ROUTES.dashboard} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setToast(null);

    const emailErr = validators.email(email);
    const passErr = validators.password(password);

    setEmailError(emailErr);
    setPasswordError(passErr);

    if (emailErr || passErr) {
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign-in failed. Try again.";
      if (
        message.toLowerCase().includes("credentials") ||
        message.toLowerCase().includes("unauthorized") ||
        message.toLowerCase().includes("password") ||
        message.toLowerCase().includes("invalid")
      ) {
        setToast("Invalid email or password.");
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-panel-brand">
        <Link to={ROUTES.home} className="login-back">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          Back to home
        </Link>

        <div className="login-brand-copy">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", marginBottom: "28px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "32px", height: "32px", background: "var(--color-text)", borderRadius: "6px" }}>
              <span style={{ fontWeight: 900, fontSize: "18px", color: "var(--color-bg)", letterSpacing: "-1px" }}>T</span>
            </div>
            <span style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.5px" }}>TransitOps</span>
          </div>

          <h1 style={{ fontSize: "clamp(1.6rem, 3vw, 2.1rem)", fontWeight: 700, margin: "0 0 14px 0", letterSpacing: "-0.04em" }}>
            Sign in to the operations desk.
          </h1>
          <p style={{ margin: 0, color: "var(--color-muted)", fontSize: "16px", lineHeight: "1.55" }}>
            Fleet, drivers, dispatch, maintenance, and cost reporting — with assignment rules applied when you act, not after the fact.
          </p>
        </div>
      </div>

      <div className="login-panel-form">
        <div className="login-card">
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: 600, margin: "0 0 8px 0" }}>Account sign-in</h2>
            <p style={{ margin: 0, color: "var(--color-muted)", fontSize: "13px" }}>
              Use the email issued for your desk. Your role is read from the account.
            </p>
          </div>

          {DEMO_MODE && (
            <div style={{
              marginBottom: "20px",
              padding: "12px 14px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "var(--color-surface-2)",
              fontSize: "13px",
              lineHeight: 1.5,
              color: "var(--color-muted)",
            }}>
              This deployment is running in demo mode because no API URL is configured. Records stay in this browser session and are not written to a shared database.
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "8px" }}>Email</label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <div style={{ position: "absolute", left: "14px", display: "flex" }}>
                  <MailIcon />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="name@company.com"
                  maxLength={254}
                  required
                  autoComplete="username"
                  style={{
                    width: "100%", padding: "12px 14px 12px 42px", background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                    borderRadius: "8px", color: "var(--color-text)", fontSize: "14px", outline: "none", boxSizing: "border-box",
                  }}
                />
              </div>
              {emailError && <div style={{ color: "var(--color-danger)", fontSize: "12px", marginTop: "6px" }}>{emailError}</div>}
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "8px" }}>Password</label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <div style={{ position: "absolute", left: "14px", display: "flex" }}>
                  <LockIcon />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  placeholder="Account password"
                  maxLength={128}
                  required
                  autoComplete="current-password"
                  style={{
                    width: "100%", padding: "12px 42px 12px 42px", background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                    borderRadius: "8px", color: "var(--color-text)", fontSize: "14px", outline: "none", boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{ position: "absolute", right: "10px", display: "flex", cursor: "pointer", background: "transparent", border: "none", padding: 4 }}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <EyeIcon />
                </button>
              </div>
              {passwordError && <div style={{ color: "var(--color-danger)", fontSize: "12px", marginTop: "6px" }}>{passwordError}</div>}
            </div>

            <p style={{ margin: 0, color: "var(--color-muted)", fontSize: "12px", lineHeight: 1.45 }}>
              Access is scoped after sign-in: Fleet Manager, Driver, Safety Officer, or Financial Analyst.
            </p>

            {error && (
              <div style={{ padding: "12px", background: "var(--color-danger-bg)", border: "1px solid var(--color-danger)", borderRadius: "8px", color: "var(--color-danger)", fontSize: "13px", textAlign: "center" }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="button"
              style={{ width: "100%", padding: "14px", marginTop: "4px", boxSizing: "border-box", opacity: submitting ? 0.7 : 1 }}
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          {DEMO_MODE && (
            <div className="login-demo-accounts">
              <p style={{ margin: "0 0 10px", fontSize: "12px", color: "var(--color-muted)" }}>
                Demo accounts · password <code>{DEMO_PASSWORD}</code>
              </p>
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(DEMO_PASSWORD);
                    setEmailError(null);
                    setPasswordError(null);
                  }}
                >
                  {account.role} · {account.email}
                </button>
              ))}
            </div>
          )}

          {!DEMO_MODE && (
            <p style={{ marginTop: "22px", textAlign: "center", color: "var(--color-muted)", fontSize: "13px" }}>
              Need access? Ask a fleet administrator to create your account.
            </p>
          )}
        </div>
      </div>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      style={{
        position: "fixed",
        top: "24px",
        right: "24px",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "16px 20px",
        background: "var(--color-danger-bg)",
        border: "1px solid var(--color-danger)",
        borderRadius: "12px",
        color: "var(--color-danger)",
        fontSize: "14px",
        fontWeight: 500,
        maxWidth: "380px",
      }}
    >
      <div style={{ flex: 1, lineHeight: "1.4" }}>{message}</div>
      <button
        onClick={onClose}
        aria-label="Dismiss"
        style={{
          border: "none",
          background: "transparent",
          color: "var(--color-danger)",
          cursor: "pointer",
          padding: "2px",
        }}
      >
        ×
      </button>
    </div>
  );
}
