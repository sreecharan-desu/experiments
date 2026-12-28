"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { UserAvatar } from "@/components/UserAvatar";
import {
  AccountDetailsFields,
  detailsFromProfile,
  type AccountDetailsForm,
} from "@/components/AccountDetailsFields";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SelectField } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { httpsPhotoURL } from "@/lib/displayName";
import { cn } from "@/lib/cn";
import type { UserProfile, UserRole } from "@/server/types/User";

type AdminUser = Omit<UserProfile, "uid"> & { role: UserRole };

const ROLE_LABEL: Record<UserRole, string> = {
  student: "Student",
  coach: "Coach / teacher",
  admin: "Admin",
};

function formatWhen(iso: string | null | undefined) {
  if (!iso) return null;
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function textOrNull(value: string | number | null | undefined) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? String(value) : null;
  const trimmed = value.trim();
  return trimmed || null;
}

function MetaCell({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p
        className={cn(
          "mt-0.5 truncate text-[13px]",
          value ? "font-semibold text-ink" : "text-faint",
        )}
      >
        {value || "Not set"}
      </p>
    </div>
  );
}

function NotifyChip({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold",
        on
          ? "border-success/25 bg-success-tint text-success"
          : "border-ink/10 bg-surface text-muted",
      )}
    >
      <span
        className={cn("mr-1.5 h-1.5 w-1.5 rounded-full", on ? "bg-success" : "bg-muted")}
        aria-hidden
      />
      {label}
      <span className="ml-1 font-semibold opacity-70">{on ? "On" : "Off"}</span>
    </span>
  );
}

export function AdminAccountCard({
  username,
  canEdit = false,
}: {
  username: string;
  canEdit?: boolean;
}) {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [details, setDetails] = useState<AccountDetailsForm>(detailsFromProfile({}));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ user: AdminUser }>(`/api/admin/users/${encodeURIComponent(username)}`)
      .then((data) => {
        if (cancelled) return;
        setUser(data.user);
        setDetails(detailsFromProfile(data.user));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  const promote = async (next: UserRole) => {
    if (!user) return;
    setBusy(true);
    try {
      await apiFetch("/api/admin/set-role", {
        method: "POST",
        body: JSON.stringify({ username: user.username, role: next }),
      });
      setUser({ ...user, role: next });
      toast.success("Role updated", { description: `@${user.username} is now ${ROLE_LABEL[next]}.` });
    } catch (err) {
      toast.error("Could not update role", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const saveDetails = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const age = details.age.trim();
      const { profile } = await apiFetch<{ profile: UserProfile }>("/api/profile/update", {
        method: "POST",
        body: JSON.stringify({
          age: age === "" ? "" : Number(age),
          gender: details.gender,
          organisation: details.organisation,
          coach: details.coach,
        }),
      });
      setUser({
        ...user,
        age: profile.age,
        gender: profile.gender,
        organisation: profile.organisation,
        coach: profile.coach,
      });
      setDetails(detailsFromProfile(profile));
      await refreshProfile();
      router.refresh();
      toast.success("Account updated");
    } catch (err) {
      toast.error("Could not save", { description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (failed) return null;
  if (!user) {
    return <Skeleton className="mt-3.5 h-12 rounded-[1.1rem]" />;
  }

  const photo = httpsPhotoURL(user.photoURL);

  return (
    <section className="mt-3.5 overflow-hidden rounded-[1.1rem] border border-brand/25 bg-surface shadow-[inset_0_1px_0_0_rgba(191,138,28,0.12)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left sm:px-4"
        aria-expanded={open}
      >
        <span className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Admin only
          </span>
          <span className="mt-0.5 block text-sm font-semibold text-ink">Account tools</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {user.isBot ? (
            <Badge tone="ink" className="uppercase">
              Bot
            </Badge>
          ) : null}
          <Badge tone={user.role === "admin" ? "brand" : "neutral"}>{ROLE_LABEL[user.role]}</Badge>
          <ChevronDown
            className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-180")}
            aria-hidden
          />
        </span>
      </button>

      {open ? (
        <div className="border-t border-ink/8">
          {/* Identity + meta */}
          <div className="flex flex-wrap items-center gap-3 border-b border-ink/8 px-3.5 py-2.5 sm:px-4">
            <UserAvatar name={user.name || user.username} photoURL={photo} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold text-ink">
                {user.name || user.username}
                <span className="ml-1.5 font-mono text-[11px] font-semibold text-muted">
                  @{user.username}
                </span>
              </p>
              <p className="truncate text-[11px] text-muted">
                {photo ? "Google photo" : "No photo"}
                {user.email ? (
                  <>
                    <span className="text-faint"> · </span>
                    <span className="font-medium text-ink/80">{user.email}</span>
                  </>
                ) : null}
              </p>
            </div>
            <Button asChild size="sm" variant="ghost" className="rounded-pill">
              <Link href="/admin">
                Directory
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-px border-b border-ink/8 bg-ink/8 sm:grid-cols-2">
            <div className="bg-surface px-3.5 py-2 sm:px-4">
              <MetaCell label="Created" value={formatWhen(user.createdAt)} />
            </div>
            <div className="bg-surface px-3.5 py-2 sm:px-4">
              <MetaCell label="Last active" value={formatWhen(user.lastActiveAt)} />
            </div>
          </div>

          {/* Details */}
          <div className="space-y-2.5 px-3.5 py-3 sm:px-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Profile details
              </p>
              {canEdit ? (
                <Button
                  size="sm"
                  className="rounded-pill"
                  onClick={() => void saveDetails()}
                  loading={saving}
                >
                  Save
                </Button>
              ) : null}
            </div>

            {canEdit ? (
              <AccountDetailsFields value={details} onChange={setDetails} disabled={saving} />
            ) : (
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-[0.85rem] border border-ink/10 bg-canvas/50 px-3 py-2.5">
                <MetaCell label="Age" value={textOrNull(user.age)} />
                <MetaCell label="Gender" value={textOrNull(user.gender)} />
                <MetaCell label="Chess academy" value={textOrNull(user.organisation)} />
                <MetaCell label="Coach" value={textOrNull(user.coach)} />
              </div>
            )}
          </div>

          {/* Notifications + role */}
          <div className="flex flex-col gap-3 border-t border-ink/8 bg-canvas-soft/40 px-3.5 py-2.5 sm:flex-row sm:items-end sm:justify-between sm:px-4">
            <div className="min-w-0">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Notifications
              </p>
              <div className="flex flex-wrap gap-1.5">
                <NotifyChip label="Tournaments" on={user.notify?.tournaments !== false} />
                <NotifyChip label="Games" on={user.notify?.games !== false} />
                <NotifyChip label="Re-engage" on={user.notify?.reengage !== false} />
              </div>
            </div>
            <SelectField
              label="Role"
              aria-label={`Role for ${user.username}`}
              value={user.role}
              disabled={busy}
              onChange={(e) => void promote(e.target.value as UserRole)}
              className="w-full max-w-[14rem] sm:ml-auto"
            >
              <option value="student">Student</option>
              <option value="coach">Coach / teacher</option>
              <option value="admin">Admin</option>
            </SelectField>
          </div>
        </div>
      ) : null}
    </section>
  );
}
