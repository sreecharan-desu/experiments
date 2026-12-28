"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { io, type Socket } from "socket.io-client";
import { auth } from "@/lib/firebase/config";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";

/**
 * Realtime online flag for one user via the live server.
 * Online = they currently have any authenticated Socket.IO connection
 * (site presence beacon, team lobby, or a live board).
 */
export function useUserOnline(userId: string | undefined): {
  online: boolean;
  ready: boolean;
} {
  const ids = useMemo(() => (userId ? [userId] : []), [userId]);
  const { onlineIds, ready } = useUsersOnline(ids);
  return {
    online: Boolean(userId && onlineIds.has(userId)),
    ready,
  };
}

/**
 * Realtime online set for several UIDs (one shared presence socket).
 */
export function useUsersOnline(userIds: string[]): {
  onlineIds: ReadonlySet<string>;
  ready: boolean;
} {
  const watchKey = userIds.filter(Boolean).join("|");
  const watchIds = useMemo(
    () => [...new Set(userIds.filter(Boolean))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [watchKey],
  );

  const [onlineIds, setOnlineIds] = useState<ReadonlySet<string>>(() => new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!watchIds.length) {
      setOnlineIds(new Set());
      setReady(false);
      return;
    }

    let cancelled = false;
    let socket: Socket | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let unsubAuth: (() => void) | null = null;

    const query = () => {
      if (!socket?.connected) return;
      socket.emit("presence:query", { userIds: watchIds }, (ack?: { online?: string[] }) => {
        if (cancelled) return;
        const ids = Array.isArray(ack?.online) ? ack!.online! : [];
        // Viewer themselves: an authenticated socket means they're online.
        const self = auth.currentUser?.uid;
        const next = new Set(ids);
        if (self && watchIds.includes(self) && socket?.connected) next.add(self);
        setOnlineIds(next);
        setReady(true);
      });
    };

    const connectWithToken = async (token: string | null) => {
      if (cancelled) return;
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
      }

      socket = io(WS_URL, {
        auth: token ? { token } : {},
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 20,
        reconnectionDelay: 800,
        reconnectionDelayMax: 6_000,
      });

      socket.on("connect", () => {
        query();
      });
    };

    unsubAuth = onAuthStateChanged(auth, (user) => {
      void (async () => {
        const token = user ? await user.getIdToken().catch(() => null) : null;
        if (cancelled) return;
        await connectWithToken(token);
      })();
    });

    timer = setInterval(query, 4_000);

    const onVisible = () => {
      if (document.visibilityState === "visible") query();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      unsubAuth?.();
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
    };
  }, [watchIds]);

  return { onlineIds, ready };
}
