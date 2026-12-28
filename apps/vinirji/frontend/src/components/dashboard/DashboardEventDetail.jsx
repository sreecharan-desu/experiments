import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LoadingState, DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import EventDetailsCard from "./EventDetailsCard";
import EventParticipantsTable from "./EventParticipantsTable";
import CapacityModal from "../vinisport/CapacityModal";
import CheckInCountdown from "../vinisport/CheckInCountdown";
import useNow from "../../hooks/useNow";
import { resolveEventTiming, resolveRegistrationCopy } from "../../utils/eventTiming";
import { formatEventDateTime } from "../vinisport/constants";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

export default function DashboardEventDetail({ eventId, isAdmin = false }) {
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [participantsData, setParticipantsData] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [showCapacityConfirm, setShowCapacityConfirm] = useState(false);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [shifting, setShifting] = useState(false);
  const now = useNow(1000);

  const loadEvent = useCallback(async ({ silent = false } = {}) => {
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
      const [eventRes, participantsRes, profileRes] = await Promise.all([
        fetch(`${API_URL}/api/events/${eventId}`, { headers }),
        fetch(`${API_URL}/api/events/${eventId}/participants`, { headers }),
        fetch(`${API_URL}/api/auth/me`, { headers }).catch(() => null),
      ]);

      const eventData = await eventRes.json();
      const participantsPayload = await participantsRes.json();
      const profileData = profileRes ? await profileRes.json() : null;

      if (!eventRes.ok || !eventData?.event) {
        throw new Error(eventData?.message || "Failed to load event");
      }
      if (!participantsRes.ok) {
        throw new Error(participantsPayload?.message || "Failed to load participants");
      }

      setEvent(eventData.event);
      setParticipantsData(participantsPayload);
      setCurrentUserId(profileData?.user?.id || profileData?.user?._id || null);
      if (silent) setError("");
    } catch (err) {
      if (!silent) {
        setError(err.message || "Unable to load event");
        setEvent(null);
        setParticipantsData(null);
      } else {
        setError(err.message || "Unable to refresh event");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [eventId, navigate]);

  const refreshEventSilent = useCallback((opts) => {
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
        const playersPerTeam = event?.type === "doubles" || event?.playersPerTeam === 2 ? 2 : (event?.playersPerTeam || 1);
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
    loadEvent({ silent: true });
  }, [loadEvent, event?.type, event?.playersPerTeam]);

  const handleTimingRefresh = useCallback(() => {
    loadEvent({ silent: true });
  }, [loadEvent]);

  const shiftEventStart = async (minutes) => {
    const token = localStorage.getItem("token");
    if (!token || shifting) return;
    try {
      setShifting(true);
      setActionMessage("");
      const response = await fetch(`${API_URL}/api/events/${eventId}/dev/shift-start`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ minutes }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to shift start");
      if (data?.event) setEvent(data.event);
      setActionMessage(data.message || `Start shifted by ${minutes} min`);
      await loadEvent({ silent: true });
    } catch (err) {
      setActionMessage(err.message || "Failed to shift start");
    } finally {
      setShifting(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const registerForEvent = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setRegistering(true);
      setActionMessage("");
      const response = await fetch(`${API_URL}/api/events/${eventId}/register`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to register");
      setActionMessage(data.message || "Registered successfully");
      await loadEvent({ silent: true });
    } catch (err) {
      setError(err.message || "Failed to register");
    } finally {
      setRegistering(false);
    }
  };

  const handleRegisterClick = () => {
    if (event?.isOverCapacity && !event?.hasJoined) {
      setShowCapacityConfirm(true);
      return;
    }
    registerForEvent();
  };


  if (loading) return <LoadingState message="Loading event..." />;

  if (!event) {
    return (
      <DataUnavailable
        title="Event not found"
        message={error || COPY.loadFailed}
        onRetry={() => loadEvent()}
      />
    );
  }

  const timing = resolveEventTiming(event, now);
  const autoCheckIn = event.options?.autoOpenCheckIn !== false;
  const showDevTimingTools = Boolean(
    import.meta.env.DEV
    && (isAdmin || event.canManage)
    && !event.isCompleted
  );
  const needsMorePlayersForGroups = (
    !event.hasSchedule
    && !event.groupsGenerated
    && event.registrationStatus === "closed"
  );
  const statusLine = [
    resolveRegistrationCopy(event, COPY, formatEventDateTime, timing),
    needsMorePlayersForGroups ? COPY.notEnoughToGenerateGroups : "",
  ].filter(Boolean).join(" ");
  const showCheckInOpensCountdown = Boolean(
    autoCheckIn
    && !timing.isPast
    && !timing.isFinished
    && timing.opensAtMs != null
    && now < timing.opensAtMs
  );
  const showCheckInOpened = Boolean(
    autoCheckIn
    && !timing.isPast
    && !timing.isFinished
    && timing.opensAtMs != null
    && now >= timing.opensAtMs
  );
  const showEventStartCountdown = Boolean(
    !timing.isPast
    && timing.startMs != null
    && (showCheckInOpened || timing.signupLocked || event.signupWithdrawLocked)
    && event.registrationStatus === "open"
  );
  return (
    <div className="vs-event-detail">
      <Link to={buildLeaguesUrl()} className="vs-link text-sm mb-4 inline-block">
        {COPY.backToEvents}
      </Link>

      <EventDetailsCard event={event} activeSub="participants" />

      <div className="vs-event-detail-section">
        <h2 className="font-bold text-base mb-1">{COPY.registrationsHeading}</h2>
        <p className={`vs-status-open ${showCheckInOpensCountdown || showCheckInOpened || showEventStartCountdown ? "mb-1" : "mb-3"}`}>
          {statusLine}
        </p>
        {showCheckInOpensCountdown && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <CheckInCountdown
              opensAtMs={timing.opensAtMs}
              label={COPY.checkInOpensInLabel}
              onOpen={handleTimingRefresh}
            />
            {showDevTimingTools && (
              <div className="vs-dev-timing" role="group" aria-label="Dev timing controls">
                <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(1)}>+1 min</button>
                <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(5)}>+5 min</button>
                <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(-1)}>−1 min</button>
              </div>
            )}
          </div>
        )}
        {showCheckInOpened && (
          <div className="vs-checkin-opened mb-3" role="status">
            <p className="vs-checkin-opened-title">{COPY.checkInOpened}</p>
            <p className="vs-checkin-opened-hint">{COPY.checkInOpenedHint}</p>
          </div>
        )}
        {showEventStartCountdown && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <CheckInCountdown
              targetMs={timing.startMs}
              label={COPY.eventStartsIn}
              onOpen={handleTimingRefresh}
            />
            {showDevTimingTools && (
              <div className="vs-dev-timing" role="group" aria-label="Dev timing controls">
                <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(1)}>+1 min</button>
                <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(5)}>+5 min</button>
                <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(-1)}>−1 min</button>
              </div>
            )}
          </div>
        )}
        {showDevTimingTools && !showCheckInOpensCountdown && !showEventStartCountdown && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-500">Dev timing</span>
            <div className="vs-dev-timing" role="group" aria-label="Dev timing controls">
              <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(1)}>+1 min</button>
              <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(5)}>+5 min</button>
              <button type="button" className="vs-dev-timing-chip" disabled={shifting} onClick={() => shiftEventStart(-1)}>−1 min</button>
            </div>
          </div>
        )}

        {/* Admin monitors only — no SIGN UP for admin/canManage */}
        {!event.hasJoined && event.canSignUp && !(isAdmin || event.canManage) && (
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-[#fafafa] px-4 py-3">
            <span className="text-sm text-gray-700">{COPY.available}</span>
            <button
              type="button"
              className="vs-btn-join"
              disabled={registering}
              onClick={handleRegisterClick}
            >
              {COPY.joinEvent}
            </button>
            {event.isOverCapacity && (
              <span className="text-xs text-gray-600">{COPY.waitlistSignupHint}</span>
            )}
          </div>
        )}

        {!event.hasJoined && event.options?.organizerDirect && !(isAdmin || event.canManage) && (
          <p className="mb-3 text-sm text-gray-600">{COPY.organizerDirectHint}</p>
        )}
        {actionMessage && (
          <div className="vs-inline-banner vs-inline-banner-success mb-3" role="status">
            {actionMessage}
          </div>
        )}

        {error && (
          <div className="vs-inline-banner vs-inline-banner-error mb-3" role="alert">
            {error}
          </div>
        )}

        {!event.hasSchedule && event.registrationStatus === "closed" && (
          <p className="text-sm text-gray-600 mb-3">
            {COPY.matchesNotGenerated}
            {" "}
            {COPY.notEnoughPlayers}
          </p>
        )}

        <EventParticipantsTable
          event={event}
          participantsData={participantsData}
          currentUserId={currentUserId}
          isAdmin={isAdmin || event.canManage}
          onPartnerUpdated={refreshEventSilent}
          onPlayerRemoved={refreshEventSilent}
        />
      </div>

      <CapacityModal
        open={showCapacityConfirm}
        onConfirm={() => {
          setShowCapacityConfirm(false);
          registerForEvent();
        }}
        onCancel={() => setShowCapacityConfirm(false)}
      />
    </div>
  );
}
