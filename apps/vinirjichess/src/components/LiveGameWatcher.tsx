"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/apiClient";
import type { TeamLiveGame } from "@/server/types/TeamPlayRequest";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";
const POLL_MS = 6_000;
const LEFT_KEY = (gameId: string) => `vinirji:left-board:${gameId}`;
const OPENED_KEY = (gameId: string) => `vinirji:opened-accept-game:${gameId}`;

type PlayReady = {
  gameId?: string;
  teamId?: string;
  accepterUsername?: string;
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

function leftBoard(gameId: string) {
  try {
    return Boolean(sessionStorage.getItem(LEFT_KEY(gameId)));
  } catch {
    return false;
  }
}

function markLeft(gameId: string) {
  try {
    sessionStorage.setItem(LEFT_KEY(gameId), "1");
  } catch {
    /* ignore */
  }
}

function clearLeft(gameId: string) {
  try {
    sessionStorage.removeItem(LEFT_KEY(gameId));
  } catch {
    /* ignore */
  }
}

function markOpened(gameId: string) {
  try {
    sessionStorage.setItem(OPENED_KEY(gameId), "1");
  } catch {
    /* ignore */
  }
}

function alreadyOpened(gameId: string) {
  try {
    return Boolean(sessionStorage.getItem(OPENED_KEY(gameId)));
  } catch {
    return false;
  }
}

/**
 * Site-wide: toast + open the board when someone accepts your challenge
 * (even on puzzles), and after a force-quit reopen resume unfinished seats.
 * Voluntary leave of a live board in this tab is respected until the next accept.
 */
export function LiveGameWatcher() {
  const { user, profile } = useAuth();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const knownRef = useRef<Set<string>>(new Set());
  const bootstrappedRef = useRef(false);
  const redirectingRef = useRef(false);
  const prevPathRef = useRef(pathname);

  // Track voluntary leave vs sitting on a board.
  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    const onMatch = pathname?.match(/^\/play\/live\/([^/]+)/);
    if (onMatch?.[1]) {
      clearLeft(onMatch[1]);
      knownRef.current.add(onMatch[1]);
    }
    const leftMatch = prev?.match(/^\/play\/live\/([^/]+)/);
    if (
      leftMatch?.[1] &&
      pathname &&
      !pathname.startsWith(`/play/live/${leftMatch[1]}`)
    ) {
      markLeft(leftMatch[1]);
    }
  }, [pathname]);

  useEffect(() => {
    if (!user || !profile) {
      knownRef.current = new Set();
      bootstrappedRef.current = false;
      redirectingRef.current = false;
      return;
    }

    let cancelled = false;
    let socket: Socket | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const openBoard = async (
      gameId: string,
      reason: "accept" | "resume",
      accepterUsername?: string,
    ) => {
      if (cancelled || redirectingRef.current || !gameId) return;
      const path = pathnameRef.current || "";
      if (path.startsWith(`/play/live/${gameId}`)) return;
      // Don't steal focus from a different live board.
      if (/^\/play\/live\//.test(path)) return;

      if (reason === "resume" && leftBoard(gameId)) return;
      if (reason === "accept" && alreadyOpened(gameId)) return;

      redirectingRef.current = true;
      markOpened(gameId);
      clearLeft(gameId);
      knownRef.current.add(gameId);

      if (reason === "accept") {
        const who = accepterUsername?.trim();
        toast.success(who ? `${who} accepted — opening board` : "Challenge accepted — opening board");
      } else {
        toast.message("Resuming your live game");
      }

      await waitForLiveServer();
      if (cancelled) {
        redirectingRef.current = false;
        return;
      }
      window.location.href = `/play/live/${gameId}`;
    };

    const sync = async (opts?: { fromReady?: PlayReady }) => {
      if (cancelled) return;
      try {
        const data = await apiFetch<{ games: TeamLiveGame[] }>("/api/me/live-games");
        const mine = (data.games || []).filter(
          (g) => g.youPlay && (g.status === "waiting" || g.status === "active"),
        );

        if (!bootstrappedRef.current) {
          for (const g of mine) knownRef.current.add(g.gameId);
          bootstrappedRef.current = true;
          // Force-quit / fresh tab: resume the newest unfinished seat.
          const top = mine[0];
          if (top) void openBoard(top.gameId, "resume");
          return;
        }

        if (opts?.fromReady?.gameId) {
          const id = opts.fromReady.gameId;
          knownRef.current.add(id);
          void openBoard(id, "accept", opts.fromReady.accepterUsername);
          return;
        }

        for (const g of mine) {
          if (knownRef.current.has(g.gameId)) continue;
          knownRef.current.add(g.gameId);
          void openBoard(g.gameId, "accept");
          break;
        }

        // Drop finished ids from known so a future rematch can notify again.
        const liveIds = new Set(mine.map((g) => g.gameId));
        for (const id of [...knownRef.current]) {
          if (!liveIds.has(id) && !(pathnameRef.current || "").startsWith(`/play/live/${id}`)) {
            knownRef.current.delete(id);
          }
        }
      } catch (err) {
        console.warn("[live-game-watcher]", err);
      }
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

      socket.on("play:ready", (payload: PlayReady) => {
        if (!payload?.gameId) return;
        void sync({ fromReady: payload });
      });
    };

    void sync();
    void connect();
    pollTimer = setInterval(() => void sync(), POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
    };
  }, [user, profile]);

  return null;
}
