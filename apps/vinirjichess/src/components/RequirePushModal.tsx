"use client";

import { Bell, ExternalLink, Smartphone } from "lucide-react";
import { usePushNotifications } from "@/lib/usePushNotifications";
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

type PushState = ReturnType<typeof usePushNotifications>;

export function RequirePushModal({
  open,
  push,
  onOpenChange,
  onEnabled,
}: {
  open: boolean;
  push: PushState;
  onOpenChange: (open: boolean) => void;
  onEnabled: () => void | Promise<void>;
}) {
  const enable = async () => {
    const ok = await push.enable();
    if (!ok) return;
    await push.refresh();
    await onEnabled();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showClose={false}>
        <DialogHeader>
          <DialogTitle>Turn on notifications</DialogTitle>
          <DialogDescription>
            Team challenges need alerts so you know when someone wants to play or when a board is
            ready.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3 text-sm text-ink">
          {!push.configured ? (
            <p>Alerts are not configured on this server yet.</p>
          ) : push.iosNeedsInstall ? (
            <p className="flex gap-2">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              On iPhone, add Vinirji Chess to your Home Screen first — then you can allow notifications.
            </p>
          ) : push.permission === "denied" ? (
            <div className="space-y-2">
              <p className="flex gap-2">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                Notifications are blocked for this site. Open your browser settings and allow
                notifications for Vinirji Chess.
              </p>
              <a
                href="https://support.google.com/chrome/answer/3220216"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-brand underline-offset-2 hover:underline"
              >
                How to unblock alerts
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>
          ) : (
            <p className="flex gap-2">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              Allow notifications when prompted. We will sync this device with your account.
            </p>
          )}
          {push.error ? <p className="text-danger">{push.error}</p> : null}
        </DialogBody>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={push.busy}>
            Cancel
          </Button>
          {push.configured && !push.iosNeedsInstall && push.permission !== "denied" ? (
            <Button onClick={() => void enable()} disabled={push.busy}>
              {push.busy ? "Enabling…" : "Enable notifications"}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
