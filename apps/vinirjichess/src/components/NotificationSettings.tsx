"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { notifyPrefsOf, type NotifyKind } from "@/lib/pushSchedule";
import { usePushNotifications } from "@/lib/usePushNotifications";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";

const LABELS: { key: NotifyKind; title: string; hint: string }[] = [
  {
    key: "tournaments",
    title: "Tournament reminders",
    hint: "A day before, 30 minutes, 5 minutes, and 1 minute before start, when the next round is due, and if the event is cancelled or finished.",
  },
  {
    key: "games",
    title: "Live games",
    hint: "When your board is ready, if an opponent leaves or resigns, on draw offers, and when the game ends.",
  },
  {
    key: "reengage",
    title: "Come back to the board",
    hint: "At most once a week if you have not opened Vinirji Chess in seven days.",
  },
];

export function NotificationSettings() {
  const { user, profile, refreshProfile } = useAuth();
  const push = usePushNotifications(Boolean(user && profile));
  const prefs = notifyPrefsOf(profile?.notify);
  const [saving, setSaving] = useState<NotifyKind | null>(null);

  if (!profile) return null;

  const toggle = async (key: NotifyKind, value: boolean) => {
    setSaving(key);
    try {
      await apiFetch("/api/profile/update", {
        method: "POST",
        body: JSON.stringify({ notify: { [key]: value } }),
      });
      await refreshProfile();
    } catch (err) {
      toast.error("Could not save alert preferences", { description: errorMessage(err) });
    } finally {
      setSaving(null);
    }
  };

  return (
    <Card>
      <CardHeader title="Alerts" />
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {push.subscribed
              ? "This device will receive web alerts."
              : push.permission === "denied"
                ? "Alerts are blocked in the browser. Allow them for this site, then try again."
                : push.iosNeedsInstall
                  ? "On iPhone, add Vinirji Chess to your Home Screen first."
                  : "Turn on web alerts for this device."}
          </p>
          {push.subscribed ? (
            <Button variant="outline" size="sm" loading={push.busy} onClick={() => void push.disable()}>
              Disable on this device
            </Button>
          ) : (
            <Button
              size="sm"
              loading={push.busy}
              disabled={push.permission === "denied" || !push.configured}
              onClick={async () => {
                const ok = await push.enable();
                if (ok) toast.success("Alerts enabled on this device");
                else if (push.error) toast.error(push.error);
              }}
            >
              Enable on this device
            </Button>
          )}
        </div>
        {push.error && !push.busy ? <p className="text-sm text-danger">{push.error}</p> : null}
        <ul className="grid gap-3">
          {LABELS.map((item) => (
            <li key={item.key} className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">{item.title}</p>
                <p className="mt-0.5 text-[13px] text-muted">{item.hint}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs[item.key]}
                disabled={saving === item.key}
                onClick={() => void toggle(item.key, !prefs[item.key])}
                className={
                  prefs[item.key]
                    ? "relative h-6 w-10 shrink-0 rounded-full bg-ink"
                    : "relative h-6 w-10 shrink-0 rounded-full bg-ink/20"
                }
              >
                <span
                  className={
                    prefs[item.key]
                      ? "absolute top-0.5 left-0.5 h-5 w-5 translate-x-4 rounded-full bg-brand"
                      : "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-surface"
                  }
                />
                <span className="sr-only">{prefs[item.key] ? "On" : "Off"}</span>
              </button>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
