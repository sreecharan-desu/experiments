import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import EventsFilters from "../vinisport/EventsFilters";
import EventsTable from "../vinisport/EventsTable";
import { DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import useEventMeta from "../../hooks/useEventMeta";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { DashboardPanel } from "./DashboardPanels";
import DashboardEventDetail from "./DashboardEventDetail";
import DashboardEventParticipants from "./DashboardEventParticipants";
import DashboardEventMatches from "./DashboardEventMatches";
import DashboardCreateEvent from "./DashboardCreateEvent";
import CapacityModal from "../vinisport/CapacityModal";
import WithdrawConfirmModal from "./WithdrawConfirmModal";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

function DashboardEventsList({ period, showSuccessBanner, isAdmin }) {
  const navigate = useNavigate();
  const { meta, loading: metaLoading, error: metaError } = useEventMeta();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeFilter, setTimeFilter] = useState(period === "past" ? "all" : "this_week");
  const [regionFilter, setRegionFilter] = useState("all");
  const [actionId, setActionId] = useState("");
  const [capacityConfirmEventId, setCapacityConfirmEventId] = useState(null);
  const [withdrawConfirmEventId, setWithdrawConfirmEventId] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    setTimeFilter(period === "past" ? "all" : "this_week");
  }, [period]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    let cancelled = false;

    const load = async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        setError("");
        const params = new URLSearchParams({
          period,
          time: timeFilter,
          region: regionFilter,
        });
        const response = await fetch(`${API_URL}/api/events?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data?.events)) {
          throw new Error(data?.message || "Failed to load events");
        }
        if (!cancelled) setEvents(data.events);
      } catch (err) {
        if (!cancelled) setError(err.message || "Unable to load events");
      } finally {
        if (!cancelled && !silent) setLoading(false);
      }
    };

    load();

    // Soft refresh so server flags stay in sync (UI also ticks locally)
    const pollId = window.setInterval(() => load({ silent: true }), 20000);

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
    };
  }, [period, timeFilter, regionFilter]);

  const refreshEventsSilent = () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const params = new URLSearchParams({
      period,
      time: timeFilter,
      region: regionFilter,
    });
    fetch(`${API_URL}/api/events?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.events)) setEvents(data.events);
      })
      .catch(() => {});
  };

  const runAction = async (eventId, action) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setActionId(`${eventId}-${action}`);
      const response = await fetch(`${API_URL}/api/events/${eventId}/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Action failed");
      setEvents((prev) => prev.map((event) => (
        String(event.id) === String(eventId) ? { ...event, ...data.event } : event
      )));
    } catch (err) {
      setError(err.message || "Action failed");
    } finally {
      setActionId("");
    }
  };

  const handleRegister = (eventId) => {
    const event = events.find((entry) => String(entry.id) === String(eventId));
    if (event?.isOverCapacity && !event?.hasJoined) {
      setCapacityConfirmEventId(eventId);
      return;
    }
    runAction(eventId, "register");
  };

  const confirmCapacityRegister = () => {
    if (!capacityConfirmEventId) return;
    const eventId = capacityConfirmEventId;
    setCapacityConfirmEventId(null);
    runAction(eventId, "register");
  };

  const confirmWithdraw = async () => {
    if (!withdrawConfirmEventId) return;

    const eventId = withdrawConfirmEventId;
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setWithdrawing(true);
      setActionId(`${eventId}-withdraw`);
      const response = await fetch(`${API_URL}/api/events/${eventId}/withdraw`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to withdraw");
      setWithdrawConfirmEventId(null);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to withdraw");
      setWithdrawConfirmEventId(null);
    } finally {
      setWithdrawing(false);
      setActionId("");
    }
  };

  const timeOptions = period === "past" ? meta.pastTimeFilters : meta.upcomingTimeFilters;

  return (
    <DashboardPanel
      title={period === "past" ? COPY.pastEvents : COPY.eventsTitle}
      subtitle={COPY.eventsListSubtitle}
      action={(
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            className={period === "upcoming" ? "vs-btn-primary" : "vs-btn-secondary"}
            onClick={() => navigate(buildLeaguesUrl())}
          >
            {COPY.upcomingEvents}
          </button>
          <button
            type="button"
            className={period === "past" ? "vs-btn-primary" : "vs-btn-secondary"}
            onClick={() => navigate(buildLeaguesUrl({ period: "past" }))}
          >
            {COPY.pastEvents}
          </button>
        </div>
      )}
    >
      {showSuccessBanner && (
        <div className="vs-success-banner mb-4">{COPY.welcomeBanner}</div>
      )}

      {metaError ? (
        <DataUnavailable title="Filters unavailable" message={COPY.metaUnavailable} />
      ) : (
        <EventsFilters
          timeFilter={timeFilter}
          regionFilter={regionFilter}
          onTimeChange={setTimeFilter}
          onRegionChange={setRegionFilter}
          timeOptions={timeOptions}
          regionOptions={meta.regions}
          loading={metaLoading}
        />
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-black bg-[#f5f5f5] text-black px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <EventsTable
        events={events}
        loading={loading}
        mode={period}
        actionId={actionId}
        isAdmin={isAdmin}
        onRegister={handleRegister}
        onCheckIn={(id) => runAction(id, "check-in")}
        onWithdraw={(id) => setWithdrawConfirmEventId(id)}
        onTimingRefresh={refreshEventsSilent}
      />

      <CapacityModal
        open={Boolean(capacityConfirmEventId)}
        onConfirm={confirmCapacityRegister}
        onCancel={() => setCapacityConfirmEventId(null)}
      />

      <WithdrawConfirmModal
        open={Boolean(withdrawConfirmEventId)}
        loading={withdrawing}
        onConfirm={confirmWithdraw}
        onCancel={() => {
          if (!withdrawing) setWithdrawConfirmEventId(null);
        }}
      />
    </DashboardPanel>
  );
}

export default function DashboardEventsSection({ showSuccessBanner = false, isAdmin = false }) {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get("eventId");
  const sub = searchParams.get("sub");
  const period = searchParams.get("period") === "past" ? "past" : "upcoming";

  if (sub === "create") {
    return <DashboardCreateEvent />;
  }

  if (eventId && sub === "matches") {
    return <DashboardEventMatches eventId={eventId} />;
  }

  if (eventId && sub === "participants") {
    return <DashboardEventParticipants eventId={eventId} isAdmin={isAdmin} />;
  }

  if (eventId) {
    return <DashboardEventDetail eventId={eventId} isAdmin={isAdmin} />;
  }

  return (
    <DashboardEventsList
      period={period}
      showSuccessBanner={showSuccessBanner}
      isAdmin={isAdmin}
    />
  );
}
