"use client";

import { useEffect, useState } from "react";
import { STATIC_PREVIEW } from "@/lib/puzzles/dailyClient";

export type LobbyFace = {
  name: string;
  username: string;
  photoURL?: string;
};

type LobbyStats = {
  players: number;
  games: number;
  members: number;
  faces: LobbyFace[];
};

function parseFaces(raw: unknown): LobbyFace[] {
  if (!Array.isArray(raw)) return [];
  const faces: LobbyFace[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const username = typeof row.username === "string" ? row.username.trim() : "";
    const name = typeof row.name === "string" ? row.name.trim() : username;
    const photoURL =
      typeof row.photoURL === "string" && row.photoURL.startsWith("https://")
        ? row.photoURL
        : undefined;
    if (!username || !name || !photoURL) continue;
    faces.push({ name, username, photoURL });
    if (faces.length === 4) break;
  }
  return faces;
}

function visitorId() {
  const key = "vinirji-visitor";
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID().replaceAll("-", "");
  sessionStorage.setItem(key, id);
  return id;
}

export function useLobbyStats() {
  const [stats, setStats] = useState<LobbyStats>({
    players: 0,
    games: 0,
    members: 0,
    faces: [],
  });

  useEffect(() => {
    // The static preview has no backend, so skip the lobby heartbeat.
    if (STATIC_PREVIEW) return;
    let cancelled = false;

    const beat = async () => {
      try {
        await fetch("/api/lobby", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId: visitorId() }),
        });
        const res = await fetch("/api/lobby", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as Partial<LobbyStats>;
        if (!cancelled) {
          setStats({
            players: Number(data.players) || 0,
            games: Number(data.games) || 0,
            members: Number(data.members) || 0,
            faces: parseFaces(data.faces),
          });
        }
      } catch {
        /* lobby stats are best-effort */
      }
    };

    void beat();
    const id = window.setInterval(beat, 12_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  return stats;
}
