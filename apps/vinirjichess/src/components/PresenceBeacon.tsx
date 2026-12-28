"use client";

import { useEffect } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "@/context/AuthContext";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";

/**
 * Keeps one authenticated live-server socket open while the user is signed in,
 * so team/profile presence shows Online across the whole app — not only on
 * team lobby or live boards.
 */
export function PresenceBeacon() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    let socket: Socket | null = null;
    let refreshTimer: ReturnType<typeof setInterval> | null = null;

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

      // Refresh the ID token periodically so a long session stays valid.
      refreshTimer = setInterval(() => {
        void user.getIdToken(true).then((next) => {
          if (!socket || cancelled || !next) return;
          socket.auth = { token: next };
        });
      }, 45 * 60_000);
    };

    void connect();

    return () => {
      cancelled = true;
      if (refreshTimer) clearInterval(refreshTimer);
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
    };
  }, [user]);

  return null;
}
