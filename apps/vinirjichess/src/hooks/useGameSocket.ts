"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase/config";
import { playMoveResultSound, playSound } from "../lib/moveSound";

export type LiveColor = "white" | "black";
export type LiveRole = "player" | "spectator";

export interface LiveMove {
  san: string;
  from: string;
  to: string;
  promotion?: string;
}

export interface LivePlayer {
  uid: string;
  username: string;
  connected: boolean;
  isBot?: boolean;
  photoURL?: string;
}

export interface LiveGone {
  since: number;
  claimAt: number;
  autoClaimAt: number;
  claimInMs: number;
}

export interface LiveState {
  gameId: string;
  status: "waiting" | "active" | "finished";
  fen: string;
  pgn: string;
  moves: LiveMove[];
  turn: LiveColor;
  clocks: Record<LiveColor, number>;
  timeControl: { initial: number; increment: number };
  result: { result: "white" | "black" | "draw"; reason: string } | null;
  drawOfferFrom: LiveColor | null;
  players: Record<LiveColor, LivePlayer>;
  tournamentId?: string;
  teamFriendly?: boolean;
  teamId?: string;
  round?: number;
  boardNumber?: number;
  firstMoveEndsAt?: number | null;
  noShowEndsAt?: number | null;
  gone?: Record<LiveColor, LiveGone | null>;
}

type ConnectionStatus = "connecting" | "connected" | "reconnecting" | "error";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";

/**
 * Connects to the live game server. The server is authoritative: this hook
 * only mirrors the state it broadcasts and never advances the game itself,
 * apart from counting down the displayed clock between server syncs.
 */
export function useGameSocket(gameId: string | undefined) {
  const socketRef = useRef<Socket | null>(null);
  const [state, setState] = useState<LiveState | null>(null);
  const [role, setRole] = useState<LiveRole | null>(null);
  const [color, setColor] = useState<LiveColor | null>(null);
  const [connection, setConnection] = useState<ConnectionStatus>("connecting");
  const [error, setError] = useState("");
  const [ratingChange, setRatingChange] = useState<
    Record<LiveColor, { before: number; after: number }> | null
  >(null);

  useEffect(() => {
    if (!gameId) return;

    let cancelled = false;
    let socket: Socket | null = null;
    let nudgeTimer: ReturnType<typeof setTimeout> | undefined;
    let unsubAuth: (() => void) | undefined;

    const connect = async () => {
      // Wait for the first auth event so a logged-in Accept does not race
      // Firebase session restore and join as an anonymous spectator.
      const user = await new Promise<typeof auth.currentUser>((resolve) => {
        unsubAuth = onAuthStateChanged(auth, (next) => {
          unsubAuth?.();
          unsubAuth = undefined;
          resolve(next);
        });
      });
      if (cancelled) return;

      // Signed-out visitors connect as anonymous spectators — no token.
      // Tournament boards allow that; team-friendly boards reject it server-side.
      const token = (await user?.getIdToken()) ?? null;

      socket = io(WS_URL, {
        auth: token ? { token } : {},
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 20,
        reconnectionDelay: 1_000 + Math.floor(Math.random() * 800),
        reconnectionDelayMax: 8_000,
        randomizationFactor: 0.5,
        timeout: 12_000,
      });
      socketRef.current = socket;

      const heard = { start: false, nudge: false };
      let seatColor: LiveColor | null = null;

      const cueGameStart = (next: LiveState | undefined) => {
        if (!next || next.status !== "active") return;
        if (!heard.start) {
          heard.start = true;
          playSound("start");
        }
        if (seatColor && next.turn === seatColor && next.moves.length < 2 && !heard.nudge) {
          heard.nudge = true;
          nudgeTimer = setTimeout(() => playSound("nudge"), 850);
        }
      };

      const join = () => {
        socket?.emit(
          "game:join",
          { gameId },
          (res: { state?: LiveState; role?: LiveRole; color?: LiveColor; error?: string }) => {
            if (cancelled) return;
            if (res?.error) {
              setError(res.error);
              setConnection("error");
              return;
            }
            setState(res.state ?? null);
            setRole(res.role ?? "spectator");
            setColor(res.color ?? null);
            setConnection("connected");
            setError("");
            seatColor = res.role === "player" ? (res.color ?? null) : null;
            cueGameStart(res.state);
          },
        );
      };

      socket.on("connect", join);

      socket.on("connect_error", (err) => {
        if (cancelled) return;
        const detail = err.message || "Could not reach the game server.";
        if (/auth|token|signed/i.test(detail)) {
          setError(detail);
          setConnection("error");
          return;
        }
        setConnection("reconnecting");
        setError(
          /websocket|timeout|xhr poll/i.test(detail)
            ? `Reconnecting to the live server…`
            : detail,
        );
      });

      socket.io.on("reconnect_attempt", () => setConnection("reconnecting"));

      // A fresh token is needed if the socket reconnects after a long drop.
      socket.io.on("reconnect", async () => {
        const fresh = await auth.currentUser?.getIdToken();
        if (socket && fresh) socket.auth = { token: fresh };
      });

      socket.on("game:state", (next: LiveState) => {
        setState(next);
        cueGameStart(next);
      });

      socket.on(
        "game:move",
        (payload: {
          move: LiveMove;
          fen: string;
          turn: LiveColor;
          clocks: Record<LiveColor, number>;
          check: boolean;
          firstMoveEndsAt?: number | null;
        }) => {
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  fen: payload.fen,
                  turn: payload.turn,
                  clocks: payload.clocks,
                  moves: [...prev.moves, payload.move],
                  drawOfferFrom: null,
                  status: "active",
                  firstMoveEndsAt: payload.firstMoveEndsAt ?? null,
                }
              : prev,
          );
          playMoveResultSound(
            {
              san: payload.move.san,
              promotion: payload.move.promotion,
              captured: payload.move.san.includes("x") ? "x" : undefined,
            },
            { check: payload.check },
          );
        },
      );

      socket.on(
        "game:clock",
        (payload: {
          clocks: Record<LiveColor, number>;
          firstMoveEndsAt?: number | null;
          gone?: LiveState["gone"];
        }) => {
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  clocks: payload.clocks,
                  firstMoveEndsAt: payload.firstMoveEndsAt ?? prev.firstMoveEndsAt,
                  gone: payload.gone ?? prev.gone,
                }
              : prev,
          );
        },
      );

      socket.on(
        "game:presence",
        (payload: { color: LiveColor; connected: boolean; gone?: LiveGone | null }) => {
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  players: {
                    ...prev.players,
                    [payload.color]: {
                      ...prev.players[payload.color],
                      connected: payload.connected,
                    },
                  },
                  gone: {
                    white: prev.gone?.white ?? null,
                    black: prev.gone?.black ?? null,
                    [payload.color]: payload.connected ? null : (payload.gone ?? null),
                  },
                }
              : prev,
          );
        },
      );

      socket.on("game:drawOffer", (payload: { from: LiveColor }) => {
        setState((prev) => (prev ? { ...prev, drawOfferFrom: payload.from } : prev));
      });

      socket.on("game:drawDeclined", () => {
        setState((prev) => (prev ? { ...prev, drawOfferFrom: null } : prev));
      });

      socket.on(
        "game:over",
        (payload: {
          result: LiveState["result"];
          clocks: Record<LiveColor, number>;
          fen: string;
          pgn: string;
        }) => {
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  status: "finished",
                  result: payload.result,
                  clocks: payload.clocks,
                  fen: payload.fen,
                  pgn: payload.pgn,
                }
              : prev,
          );
          playSound("end");
        },
      );

      socket.on("game:rated", setRatingChange);
    };

    void connect();

    return () => {
      cancelled = true;
      unsubAuth?.();
      if (nudgeTimer) clearTimeout(nudgeTimer);
      socket?.removeAllListeners();
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [gameId]);

  const sendMove = useCallback(
    (from: string, to: string, promotion?: string) =>
      new Promise<boolean>((resolve) => {
        const socket = socketRef.current;
        if (!socket || !gameId) return resolve(false);
        socket.emit(
          "game:move",
          { gameId, from, to, promotion },
          (res: { ok?: boolean; error?: string }) => {
            if (res?.error) {
              playSound("illegal");
              resolve(false);
            } else {
              resolve(true);
            }
          },
        );
      }),
    [gameId],
  );

  const resign = useCallback(() => {
    socketRef.current?.emit("game:resign", { gameId });
  }, [gameId]);

  const offerDraw = useCallback(() => {
    socketRef.current?.emit("game:offerDraw", { gameId });
  }, [gameId]);

  const respondToDraw = useCallback(
    (accept: boolean) => {
      socketRef.current?.emit("game:respondDraw", { gameId, accept });
    },
    [gameId],
  );

  const claimWin = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        const socket = socketRef.current;
        if (!socket || !gameId) return resolve(false);
        socket.emit("game:claim", { gameId }, (res: { ok?: boolean; error?: string }) => {
          resolve(!res?.error);
        });
      }),
    [gameId],
  );

  return {
    state,
    role,
    color,
    connection,
    error,
    ratingChange,
    sendMove,
    resign,
    offerDraw,
    respondToDraw,
    claimWin,
  };
}

/**
 * Smoothly counts the active player's clock down between server syncs so the
 * display does not jump once a second.
 */
export function useDisplayClock(state: LiveState | null) {
  const clocks = state?.clocks;
  const status = state?.status;
  const turn = state?.turn;

  const [display, setDisplay] = useState<Record<LiveColor, number>>(
    () => clocks ?? { white: 0, black: 0 },
  );

  useEffect(() => {
    if (!clocks) return;
    // Measured once per sync so the countdown stays anchored to the server's
    // last authoritative reading rather than drifting on its own.
    const syncedAt = Date.now();
    const id = setInterval(() => {
      if (status !== "active" || !turn) {
        setDisplay(clocks);
        return;
      }
      const elapsed = Date.now() - syncedAt;
      setDisplay({ ...clocks, [turn]: Math.max(0, clocks[turn] - elapsed) });
    }, 100);
    return () => clearInterval(id);
  }, [clocks, status, turn]);

  return display;
}
