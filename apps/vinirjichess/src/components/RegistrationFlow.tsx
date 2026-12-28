"use client";

import { useState } from "react";
import type { User } from "firebase/auth";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiFetch, errorMessage } from "../lib/apiClient";
import { AuthCard, authPrimaryBtn } from "./auth/AuthShell";
import { Button } from "./ui/Button";
import { Input, SelectField } from "./ui/Input";
import { usernameRulesHint } from "@/lib/username";

import { useRouter } from "next/navigation";
import { safeNextPath } from "../lib/safeNext";
import { clearPendingInvite, pendingInviteCode, pendingInvitePath } from "../lib/pendingInvite";

function googleProfileDefaults(user: User) {
  const fromEmail = (user.email?.split("@")[0] ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .replace(/^[^a-z]+/, "")
    .slice(0, 20);
  return {
    name: user.displayName?.trim() ?? "",
    username: fromEmail,
    gender: "Other",
    coach: "",
  };
}

export default function RegistrationFlow({
  user,
  redirectTo,
}: {
  user: User;
  redirectTo?: string | null;
}) {
  const { refreshProfile } = useAuth();
  const router = useRouter();
  const next = safeNextPath(redirectTo ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState(() => googleProfileDefaults(user));

  const set = (key: keyof typeof formData) => (value: string) =>
    setFormData((prev) => ({ ...prev, [key]: value }));

  const handleFinalize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.username.trim()) return;

    setLoading(true);
    setError("");

    try {
      const inviteCode = pendingInviteCode();
      const data = await apiFetch<{
        success: boolean;
        username: string;
        team?: { teamId: string; name: string } | null;
      }>("/api/register", {
        method: "POST",
        body: JSON.stringify({
          email: user.email,
          inviteCode: inviteCode ?? undefined,
          profileData: {
            name: formData.name,
            username: formData.username,
            gender: formData.gender,
            coach: formData.coach || undefined,
            photoURL: user.photoURL ?? undefined,
          },
        }),
      });
      await refreshProfile();
      if (data.team) {
        clearPendingInvite();
        router.replace(`/teams/${data.team.teamId}`);
        return;
      }
      router.replace(next ?? pendingInvitePath() ?? "/");
    } catch (err) {
      setError(errorMessage(err, "Could not create your profile. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const avatarUrl = user.photoURL;
  const avatarFallback = (formData.name[0] ?? user.email?.[0] ?? "?").toUpperCase();

  return (
    <div>
      <div className="mb-7">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt=""
            className="mb-5 h-14 w-14 rounded-control border border-ink/10 object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-control bg-brand text-lg font-medium text-brand-ink">
            {avatarFallback}
          </span>
        )}
        <p className="text-eyebrow text-muted">
          Step 2 of 2
        </p>
        <h1 className="mt-2 font-sans text-[28px] font-medium tracking-tight text-ink">
          Your profile
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          {user.email
            ? `Signed in as ${user.email}. Pick a unique username — this is your public page.`
            : "Pick a unique username — this is your public page."}
        </p>
      </div>

      <form onSubmit={handleFinalize}>
        <AuthCard className="space-y-3.5">
          <Input
            required
            variant="account"
            label="Username"
            placeholder="yourname"
            autoComplete="username"
            spellCheck={false}
            hint={`vinirjichess.org/${formData.username.trim().toLowerCase() || "username"} · ${usernameRulesHint()}`}
            value={formData.username}
            onChange={(e) => set("username")(e.target.value)}
          />

          <Input
            required
            variant="account"
            label="Full name"
            placeholder="Your name"
            autoComplete="name"
            value={formData.name}
            onChange={(e) => set("name")(e.target.value)}
          />

          <SelectField
            variant="account"
            label="Gender"
            value={formData.gender}
            onChange={(e) => set("gender")(e.target.value)}
          >
            <option value="Other">Other</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </SelectField>

          <Input
            variant="account"
            label="Coach"
            hint="Optional"
            placeholder="Coach name"
            value={formData.coach}
            onChange={(e) => set("coach")(e.target.value)}
          />

          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-control border border-[#be123c]/20 bg-[#fff1f2] px-3 py-2.5 text-[12px] font-medium text-[#be123c]"
            >
              <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden />
              {error}
            </p>
          ) : null}

          <Button type="submit" loading={loading} className={authPrimaryBtn()}>
            Finish and play
          </Button>
        </AuthCard>
      </form>
    </div>
  );
}
