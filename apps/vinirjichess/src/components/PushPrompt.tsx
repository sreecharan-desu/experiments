"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePushNotifications } from "@/lib/usePushNotifications";
import { Button } from "@/components/ui/Button";

const DISMISS_KEY = "abc-push-prompt";
const DISMISS_MS = 14 * 24 * 60 * 60 * 1000;

function isDismissed() {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

function dismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_MS));
  } catch {
    /* private mode */
  }
}

export function PushPrompt() {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const push = usePushNotifications(Boolean(user && profile));
  const [hidden, setHidden] = useState(true);
  const inGame = Boolean(
    pathname &&
      (/^\/play\/computer\/?$/.test(pathname) ||
        /^\/play\/live\//.test(pathname) ||
        /^\/puzzles\/(rush|storm|jet)/.test(pathname)),
  );

  useEffect(() => {
    setHidden(isDismissed());
  }, []);

  if (!user || !profile) return null;
  if (inGame) return null;
  if (hidden) return null;
  if (!push.configured) return null;
  if (push.subscribed || push.permission === "granted") return null;
  if (push.permission === "denied") return null;
  if (push.iosNeedsInstall) {
    return (
      <div className="border-b border-brand bg-brand/50 px-3 py-2.5">
        <div className="mx-auto flex max-w-5xl items-start justify-between gap-3">
          <p className="text-sm text-ink">
            <Bell className="mr-1.5 inline h-3.5 w-3.5 align-text-top" aria-hidden />
            Add Vinirji Chess to your Home Screen to get tournament and board alerts on this iPhone.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              dismiss();
              setHidden(true);
            }}
          >
            Not now
          </Button>
        </div>
      </div>
    );
  }
  if (!push.supported) return null;

  return (
    <div className="border-b border-brand bg-brand/50 px-3 py-2.5">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink">
          <Bell className="mr-1.5 inline h-3.5 w-3.5 align-text-top" aria-hidden />
          Get a ping when a tournament is about to start, or when your board is ready.
        </p>
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              dismiss();
              setHidden(true);
            }}
          >
            Not now
          </Button>
          <Button
            size="sm"
            loading={push.busy}
            onClick={async () => {
              const ok = await push.enable();
              if (ok) {
                dismiss();
                setHidden(true);
              }
            }}
          >
            Enable alerts
          </Button>
        </div>
      </div>
    </div>
  );
}
