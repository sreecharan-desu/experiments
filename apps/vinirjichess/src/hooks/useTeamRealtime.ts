"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { auth } from "@/lib/firebase/config";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";

export type TeamRealtimeKind = "play" | "roster" | "team";

type TeamChanged = {
  teamId: string;
  kind: TeamRealtimeKind;
  at?: number;
};

type TeamPresence = {
  teamId: string;
  online: string[];
};

/**
 * Live team lobby channel. Subscribes to Socket.IO room team:{id} and invokes
 * onChange whenever the server broadcasts play/roster updates.
 * Also tracks which watched member UIDs are online on the live server.
 */
export function useTeamRealtime(
  teamId: string | undefined,
  active: boolean,
  onChange: (kind: TeamRealtimeKind) => void,
  options?: {
    /** Member UIDs to resolve online/offline for. */
    watchUserIds?: string[];
  },
): { onlineUserIds: ReadonlySet<string> } {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const watchRef = useRef<string[]>(options?.watchUserIds ?? []);
  watchRef.current = options?.watchUserIds ?? [];

  const [onlineUserIds, setOnlineUserIds] = useState<ReadonlySet<string>>(() => new Set());
  const watchKey = (options?.watchUserIds ?? []).join("|");

  useEffect(() => {
    if (!active || !teamId) {
      setOnlineUserIds(new Set());
      return;
    }

    let cancelled = false;
    let socket: Socket | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const applyOnline = (ids: string[] | undefined) => {
      if (!Array.isArray(ids)) return;
      setOnlineUserIds(new Set(ids));
    };

    const queryPresence = () => {
      const userIds = watchRef.current.filter(Boolean);
      if (!socket?.connected || !userIds.length) return;
      socket.emit(
        "team:presence:query",
        { teamId, userIds },
        (ack?: { online?: string[]; error?: string }) => {
          if (cancelled) return;
          if (ack?.error) {
            console.warn("[team-presence]", ack.error);
            return;
          }
          applyOnline(ack?.online);
        },
      );
    };

    const connect = async () => {
      const token = (await auth.currentUser?.getIdToken()) ?? null;
      if (!token || cancelled) return;

      socket = io(WS_URL, {
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 20,
        reconnectionDelay: 800,
        reconnectionDelayMax: 6_000,
      });

      const subscribe = () => {
        socket?.emit(
          "team:subscribe",
          { teamId },
          (ack?: { ok?: boolean; error?: string; online?: string[] }) => {
            if (ack?.error) console.warn("[team-realtime]", ack.error);
            if (ack?.online) applyOnline(ack.online);
            queryPresence();
          },
        );
      };

      socket.on("connect", subscribe);
      socket.on("team:changed", (payload: TeamChanged) => {
        if (!payload || payload.teamId !== teamId) return;
        onChangeRef.current(payload.kind || "team");
      });
      socket.on("team:presence", (payload: TeamPresence) => {
        if (!payload || payload.teamId !== teamId) return;
        // Lobby-only snapshot — prefer the roster query result when available.
        if (!watchRef.current.length) applyOnline(payload.online);
        else queryPresence();
      });
    };

    void connect();
    pollTimer = setInterval(queryPresence, 8_000);

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        onChangeRef.current("team");
        queryPresence();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      if (socket) {
        socket.emit("team:unsubscribe", { teamId });
        socket.removeAllListeners();
        socket.disconnect();
      }
    };
    // watchKey re-subscribes when roster membership changes
  }, [active, teamId, watchKey]);

  return { onlineUserIds };
}
