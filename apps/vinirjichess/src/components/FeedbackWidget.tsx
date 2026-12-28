"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { SelectField } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import type { FeedbackKind } from "@/server/types/Feedback";

const fieldBase =
  "w-full rounded-control border border-brand/40 bg-surface px-3.5 py-2.5 text-sm text-ink transition-colors duration-150 placeholder:text-faint focus:border-brand focus:outline-none disabled:opacity-60";

export function FeedbackWidget({
  raisedForTabs = false,
}: {
  /** Lift above the mobile tab bar when it is visible. */
  raisedForTabs?: boolean;
}) {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>("bug");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const signedIn = Boolean(user && profile);

  // Dense play UIs (team stage, live board) — FAB overlaps Start / dock / clocks.
  const hideFab =
    pathname === "/teams" ||
    Boolean(pathname?.startsWith("/teams/")) ||
    Boolean(pathname?.startsWith("/play"));

  const reset = () => {
    setKind("bug");
    setMessage("");
    setBusy(false);
  };

  const submit = async () => {
    if (!signedIn) return;
    setBusy(true);
    try {
      await apiFetch("/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          kind,
          message,
          pagePath: pathname || "/",
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : undefined,
        }),
      });
      toast.success("Thanks — we got your note.");
      setOpen(false);
      reset();
    } catch (err) {
      toast.error("Could not send", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!hideFab ? (
        <div
          className={cn(
            "pointer-events-none fixed z-30",
            "right-2 sm:right-3",
            raisedForTabs
              ? "bottom-[calc(var(--tab-h)+0.5rem)] lg:bottom-3"
              : "bottom-[max(0.5rem,env(safe-area-inset-bottom,0px))]",
          )}
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-pill border border-ink/10 bg-surface text-ink shadow-hard-sm transition-colors hover:border-brand/50 hover:bg-brand-tint"
            aria-label="Report a bug or send feedback"
            title="Feedback"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bug or feedback</DialogTitle>
            <DialogDescription>
              Tell us what went wrong or what would help. Admins read these.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            {!signedIn ? (
              <p className="text-sm text-muted">
                <Link href="/login" className="font-bold text-ink underline-offset-2 hover:underline">
                  Log in
                </Link>{" "}
                so we can follow up if needed.
              </p>
            ) : (
              <>
                <SelectField
                  label="Type"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as FeedbackKind)}
                >
                  <option value="bug">Something is broken</option>
                  <option value="feedback">Idea or feedback</option>
                </SelectField>
                <div className="w-full">
                  <label htmlFor="feedback-message" className="mb-1.5 block text-eyebrow text-muted">
                    Details
                  </label>
                  <textarea
                    id="feedback-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={5}
                    maxLength={2000}
                    placeholder="What happened? What did you expect?"
                    className={fieldBase}
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    Page: <span className="font-mono text-ink/80">{pathname || "/"}</span>
                  </p>
                </div>
              </>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            {signedIn ? (
              <Button
                onClick={() => void submit()}
                loading={busy}
                disabled={message.trim().length < 10}
              >
                Send
              </Button>
            ) : (
              <Button asChild>
                <Link href="/login">Log in</Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
