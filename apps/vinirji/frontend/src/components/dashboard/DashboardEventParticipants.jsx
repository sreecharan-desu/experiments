import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoadingState, DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import EventDetailsCard from "./EventDetailsCard";
import EventParticipantsTable from "./EventParticipantsTable";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

export default function DashboardEventParticipants({ eventId, isAdmin = false }) {
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [participantsData, setParticipantsData] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async ({ silent = false } = {}) => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      if (!silent) {
        setLoading(true);
        setError("");
      }
      const headers = { Authorization: `Bearer ${token}` };
      const [eventRes, participantsRes, meRes] = await Promise.all([
        fetch(`${API_URL}/api/events/${eventId}`, { headers }),
        fetch(`${API_URL}/api/events/${eventId}/participants`, { headers }),
        fetch(`${API_URL}/api/auth/me`, { headers }).catch(() => null),
      ]);

      const eventData = await eventRes.json();
      const participantsPayload = await participantsRes.json();
      const meData = meRes ? await meRes.json() : null;

      if (!eventRes.ok) throw new Error(eventData?.message || "Failed to load event");
      if (!participantsRes.ok) {
        throw new Error(participantsPayload?.message || "Failed to load participants");
      }

      setEvent(eventData.event);
      setParticipantsData(participantsPayload);
      setCurrentUserId(meData?.user?.id || meData?.user?._id || null);
    } catch (err) {
      if (!silent) {
        setError(err.message || "Unable to load participants");
        setEvent(null);
        setParticipantsData(null);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [eventId, navigate]);

  const refreshSilent = useCallback((opts) => {
    if (opts?.localCheckIn) {
      const { userId, checkedIn } = opts.localCheckIn;
      const id = String(userId);
      setParticipantsData((prev) => {
        if (!prev) return prev;
        const patchRows = (rows = []) => rows.map((row) => (
          String(row.userId) === id ? { ...row, checkedIn: Boolean(checkedIn) } : row
        ));
        const main = patchRows(prev.main);
        const waitlist = patchRows(prev.waitlist);
        const participants = patchRows(prev.participants);
        const playersPerTeam = event?.type === "doubles" || event?.playersPerTeam === 2
          ? 2
          : (event?.playersPerTeam || 1);
        const checkedMain = main.filter((row) => row.checkedIn).length;
        return {
          ...prev,
          main,
          waitlist,
          participants,
          teamsCheckedIn: Math.floor(checkedMain / playersPerTeam),
        };
      });
      return;
    }
    loadData({ silent: true });
  }, [loadData, event?.type, event?.playersPerTeam]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState message="Loading participants..." />;

  if (!event) {
    return (
      <DataUnavailable
        title="Event not found"
        message={error || COPY.loadFailed}
        onRetry={() => loadData()}
      />
    );
  }

  return (
    <div>
      <EventDetailsCard event={event} activeSub="participants" />

      <EventParticipantsTable
        event={event}
        participantsData={participantsData}
        currentUserId={currentUserId}
        isAdmin={isAdmin || event.canManage}
        onPartnerUpdated={refreshSilent}
        onPlayerRemoved={refreshSilent}
      />
    </div>
  );
}
