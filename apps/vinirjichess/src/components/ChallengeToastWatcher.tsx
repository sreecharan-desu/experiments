"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";

type ChallengeEvent = {
  teamId?: string;
  requestId?: string;
  kind?: "direct" | "open";
  fromUsername?: string;
  at?: number;
};

async function waitForLiveServer(ms = 2500) {
  const started = Date.now();
  while (Date.now() - started < ms) {
    try {
      const res = await fetch(`${WS_URL.replace(/\/$/, "")}/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(600),
      });
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}

/**
 * Site-wide: when someone challenges you, show an Accept/Decline toast
 * (push is separate). Also honors service-worker deep-link postMessages.
 */
export function ChallengeToastWatcher() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const seenRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.type !== "vinirjichess:navigate" || typeof data.url !== "string") return;
      router.push(data.url);
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", onMessage);
  }, [router]);

  useEffect(() => {
    if (!user || !profile) return;

    let cancelled = false;
    let socket: Socket | null = null;

    const accept = async (teamId: string, requestId: string, toastId: string | number) => {
      try {
        const result = await apiFetch<{ gameId: string }>(
          `/api/teams/${teamId}/play-requests/${requestId}/accept`,
          { method: "POST" },
        );
        toast.dismiss(toastId);
        toast.success("Game ready — opening board");
        await waitForLiveServer();
        window.location.href = `/play/live/${result.gameId}`;
      } catch (err) {
        toast.error("Could not accept", { description: errorMessage(err) });
      }
    };

    const decline = async (teamId: string, requestId: string, toastId: string | number) => {
      try {
        await apiFetch(`/api/teams/${teamId}/play-requests/${requestId}/decline`, {
          method: "POST",
        });
        toast.dismiss(toastId);
        toast.message("Challenge declined");
      } catch (err) {
        toast.error("Could not decline", { description: errorMessage(err) });
      }
    };

    const showToast = (payload: ChallengeEvent) => {
      const teamId = payload.teamId?.trim();
      const requestId = payload.requestId?.trim();
      if (!teamId || !requestId || cancelled) return;
      if (seenRef.current.has(requestId)) return;
      seenRef.current.add(requestId);

      const who = payload.fromUsername?.trim() || "A teammate";
      const open = payload.kind === "open";
      const id = toast(`${who} ${open ? "posted an open challenge" : "challenged you"}`, {
        description: open
          ? "First to accept gets the board."
          : "Accept to sit, or decline.",
        duration: 28_000,
        action: {
          label: "Accept",
          onClick: () => void accept(teamId, requestId, id),
        },
        ...(open
          ? {
              cancel: {
                label: "View",
                onClick: () => router.push(`/teams/${teamId}?challenge=${requestId}`),
              },
            }
          : {
              cancel: {
                label: "Decline",
                onClick: () => void decline(teamId, requestId, id),
              },
            }),
      });
    };

    const connect = async () => {
      const token = await user.getIdToken().catch(() => null);
      if (!token || cancelled) return;
      socket = io(WS_URL, {
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 30,
        reconnectionDelay: 1_000,
        reconnectionDelayMax: 8_000,
      });
      socket.on("play:challenge", (payload: ChallengeEvent) => showToast(payload));
    };

    void connect();

    return () => {
      cancelled = true;
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
    };
  }, [user, profile, router]);

  return null;
}
