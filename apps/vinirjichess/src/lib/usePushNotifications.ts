"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";

const SW_URL = "/sw.js";

type PushStatus = {
  supported: boolean;
  configured: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
  busy: boolean;
  error: string | null;
  iosNeedsInstall: boolean;
};

const IDLE: PushStatus = {
  supported: false,
  configured: false,
  permission: "unsupported",
  subscribed: false,
  busy: false,
  error: null,
  iosNeedsInstall: false,
};

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

function iosNeedsHomeScreen() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
  return ios && !standalone;
}

function pushSupported() {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration(SW_URL);
  return reg?.pushManager.getSubscription() ?? null;
}

export function usePushNotifications(active: boolean) {
  const [status, setStatus] = useState<PushStatus>(IDLE);

  const refresh = useCallback(async () => {
    if (!active || !pushSupported()) {
      setStatus({
        ...IDLE,
        iosNeedsInstall: typeof window !== "undefined" && iosNeedsHomeScreen(),
      });
      return;
    }

    let configured = false;
    let publicKey: string | null = null;
    let serverSubscribed = false;
    try {
      const data = await apiFetch<{
        configured: boolean;
        publicKey: string | null;
        subscribed?: boolean;
      }>("/api/push");
      configured = data.configured;
      publicKey = data.publicKey;
      serverSubscribed = Boolean(data.subscribed);
    } catch {
      configured = false;
    }

    const permission = Notification.permission;
    const sub = permission === "granted" ? await currentSubscription() : null;
    let subscribed = serverSubscribed;
    let syncError: string | null = null;

    if (configured && permission === "granted" && publicKey) {
      try {
        await ensureSubscription(publicKey);
        const synced = await apiFetch<{ subscribed?: boolean }>("/api/push");
        subscribed = Boolean(synced.subscribed);
      } catch (err) {
        subscribed = false;
        syncError =
          err instanceof Error ? err.message : "Could not sync notifications with the server.";
      }
    } else if (permission === "granted" && sub) {
      subscribed = serverSubscribed;
    }

    setStatus({
      supported: true,
      configured,
      permission,
      subscribed,
      busy: false,
      error: syncError,
      iosNeedsInstall: iosNeedsHomeScreen(),
    });
  }, [active]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enable = useCallback(async () => {
    setStatus((prev) => ({ ...prev, busy: true, error: null }));
    try {
      if (!pushSupported()) throw new Error("This browser cannot show web alerts.");
      const data = await apiFetch<{
        configured: boolean;
        publicKey: string | null;
        subscribed?: boolean;
      }>("/api/push");
      if (!data.configured || !data.publicKey) {
        throw new Error("Alerts are not set up on this server yet.");
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus((prev) => ({
          ...prev,
          busy: false,
          permission,
          error: permission === "denied" ? "Alerts are blocked in the browser." : null,
        }));
        return false;
      }
      await ensureSubscription(data.publicKey);
      const synced = await apiFetch<{ subscribed?: boolean }>("/api/push");
      if (!synced.subscribed) {
        throw new Error("Could not register this device for alerts.");
      }
      setStatus((prev) => ({
        ...prev,
        busy: false,
        permission: "granted",
        subscribed: true,
        configured: true,
        supported: true,
        error: null,
      }));
      return true;
    } catch (err) {
      setStatus((prev) => ({
        ...prev,
        busy: false,
        subscribed: false,
        error: err instanceof Error ? err.message : "Could not enable alerts.",
      }));
      return false;
    }
  }, []);

  const disable = useCallback(async () => {
    setStatus((prev) => ({ ...prev, busy: true, error: null }));
    try {
      const sub = await currentSubscription();
      if (sub) {
        await apiFetch("/api/push", {
          method: "DELETE",
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => undefined);
        await sub.unsubscribe();
      }
      setStatus((prev) => ({ ...prev, busy: false, subscribed: false }));
    } catch (err) {
      setStatus((prev) => ({
        ...prev,
        busy: false,
        error: err instanceof Error ? err.message : "Could not turn alerts off.",
      }));
    }
  }, []);

  return { ...status, enable, disable, refresh };
}

async function ensureSubscription(publicKey: string) {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
  await reg.update().catch(() => undefined);
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }
  const json = sub.toJSON();
  await apiFetch("/api/push", {
    method: "POST",
    body: JSON.stringify({
      endpoint: json.endpoint,
      keys: json.keys,
    }),
  });
  return sub;
}
