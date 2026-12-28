"use client";

import { useCallback, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { usePushNotifications } from "@/lib/usePushNotifications";
import { RequirePushModal } from "@/components/RequirePushModal";

export function useRequirePush() {
  const { user, profile } = useAuth();
  const push = usePushNotifications(Boolean(user && profile));
  const [open, setOpen] = useState(false);
  const pending = useRef<(() => void | Promise<void>) | null>(null);

  const runPending = useCallback(async () => {
    const action = pending.current;
    pending.current = null;
    if (action) await action();
  }, []);

  const withPush = useCallback(
    async (action: () => void | Promise<void>) => {
      await push.refresh();
      if (push.subscribed && push.permission === "granted") {
        await action();
        return true;
      }
      pending.current = action;
      setOpen(true);
      return false;
    },
    [push],
  );

  const onEnabled = useCallback(async () => {
    setOpen(false);
    await runPending();
  }, [runPending]);

  const onCancel = useCallback(() => {
    pending.current = null;
    setOpen(false);
  }, []);

  const modal = (
    <RequirePushModal
      open={open}
      push={push}
      onOpenChange={(next) => {
        if (!next) onCancel();
        else setOpen(true);
      }}
      onEnabled={onEnabled}
    />
  );

  return { withPush, push, modal };
}
