"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import type { TeamPlayRequest } from "@/server/types/TeamPlayRequest";
import { useTeamRealtime } from "@/hooks/useTeamRealtime";

/** Backup poll if the socket drops — realtime is primary. */
const POLL_MS = 8_000;

export function useTeamPlayRequests(teamId: string, active: boolean) {
  const [requests, setRequests] = useState<TeamPlayRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!active || !teamId) return;
    try {
      const data = await apiFetch<{ requests: TeamPlayRequest[] }>(
        `/api/teams/${teamId}/play-requests`,
      );
      setRequests(data.requests);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Could not load play requests."));
    } finally {
      setLoading(false);
    }
  }, [active, teamId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(id);
  }, [active, load]);

  useTeamRealtime(teamId, active, (kind) => {
    if (kind === "play" || kind === "team") void load();
  });

  return { requests, loading, error, reload: load };
}
