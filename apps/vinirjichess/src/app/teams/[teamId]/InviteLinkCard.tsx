"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy, Link2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/cn";

type CopiedKind = "code" | "link" | null;

/** Compact invite chip for the team header — code + icon actions, no ghost button spam. */
export function InviteLinkCard({
  teamId,
  inviteCode,
  onRotated,
  className,
}: {
  teamId: string;
  inviteCode: string;
  onRotated: (code: string) => void;
  className?: string;
}) {
  const [copied, setCopied] = useState<CopiedKind>(null);
  const [busy, setBusy] = useState(false);

  const link =
    typeof window === "undefined" ? "" : `${window.location.origin}/join/${inviteCode}`;

  const markCopied = (kind: CopiedKind) => {
    setCopied(kind);
    window.setTimeout(() => setCopied((cur) => (cur === kind ? null : cur)), 1600);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode);
      markCopied("code");
      toast.success("Code copied");
    } catch {
      toast.error("Could not copy the code");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      markCopied("link");
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const rotate = async () => {
    if (
      !window.confirm(
        "Reset the invite link? The current code and link will stop working for new joins.",
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const { inviteCode: next } = await apiFetch<{ inviteCode: string }>(
        `/api/teams/${teamId}/invite`,
        { method: "POST" },
      );
      onRotated(next);
      setCopied(null);
      toast.success("Invite reset");
    } catch (err) {
      toast.error("Could not reset the invite", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={cn(
        "inline-flex max-w-full items-center gap-0.5 rounded-pill border border-ink/12 bg-canvas py-0.5 pl-2.5 pr-0.5",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => void copyCode()}
        className="min-w-0 truncate font-mono text-[12px] font-semibold tracking-[0.14em] text-ink hover:text-accent"
        title="Copy invite code"
        aria-label={`Copy invite code ${inviteCode}`}
      >
        {inviteCode}
      </button>
      <span className="mx-0.5 h-3 w-px shrink-0 bg-ink/15" aria-hidden />
      <IconBtn
        label={copied === "code" ? "Code copied" : "Copy code"}
        onClick={() => void copyCode()}
      >
        {copied === "code" ? (
          <Check className="h-3.5 w-3.5 text-success" aria-hidden />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden />
        )}
      </IconBtn>
      <IconBtn
        label={copied === "link" ? "Link copied" : "Copy link"}
        onClick={() => void copyLink()}
      >
        {copied === "link" ? (
          <Check className="h-3.5 w-3.5 text-success" aria-hidden />
        ) : (
          <Link2 className="h-3.5 w-3.5" aria-hidden />
        )}
      </IconBtn>
      <IconBtn label="Reset invite" onClick={() => void rotate()} disabled={busy}>
        <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} aria-hidden />
      </IconBtn>
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink disabled:opacity-50"
    >
      {children}
    </button>
  );
}
