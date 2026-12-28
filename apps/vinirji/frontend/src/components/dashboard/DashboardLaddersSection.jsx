import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import LaddersFilters from "../vinisport/LaddersFilters";
import LaddersTable from "../vinisport/LaddersTable";
import { DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import useLadderMeta from "../../hooks/useLadderMeta";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { DashboardPanel } from "./DashboardPanels";
import DashboardLadderDetail from "./DashboardLadderDetail";
import DashboardLadderParticipants from "./DashboardLadderParticipants";
import DashboardLadderMatches from "./DashboardLadderMatches";
import DashboardCreateLadder from "./DashboardCreateLadder";
import CapacityModal from "../vinisport/CapacityModal";
import WithdrawConfirmModal from "./WithdrawConfirmModal";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

function DashboardLaddersList({ period, showSuccessBanner, isAdmin }) {
  const navigate = useNavigate();
  const { meta, loading: metaLoading, error: metaError } = useLadderMeta();
  const [ladders, setLadders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeFilter, setTimeFilter] = useState(period === "past" ? "all" : "this_week");
  const [regionFilter, setRegionFilter] = useState("all");
  const [actionId, setActionId] = useState("");
  const [capacityConfirmLadderId, setCapacityConfirmLadderId] = useState(null);
  const [withdrawConfirmLadderId, setWithdrawConfirmLadderId] = useState(null);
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
        const response = await fetch(`${API_URL}/api/ladders?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        const list = data?.ladders || data?.events;
        if (!response.ok || !Array.isArray(list)) {
          throw new Error(data?.message || "Failed to load ladders");
        }
        if (!cancelled) setLadders(list);
      } catch (err) {
        if (!cancelled) setError(err.message || "Unable to load ladders");
      } finally {
        if (!cancelled && !silent) setLoading(false);
      }
    };

    load();

    const pollId = window.setInterval(() => load({ silent: true }), 20000);

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
    };
  }, [period, timeFilter, regionFilter]);

  const refreshLaddersSilent = () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const params = new URLSearchParams({
      period,
      time: timeFilter,
      region: regionFilter,
    });
    fetch(`${API_URL}/api/ladders?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        const list = data?.ladders || data?.events;
        if (Array.isArray(list)) setLadders(list);
      })
      .catch(() => {});
  };

  const runAction = async (ladderId, action) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setActionId(`${ladderId}-${action}`);
      const response = await fetch(`${API_URL}/api/ladders/${ladderId}/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Action failed");
      const updated = data.ladder || data.event;
      setLadders((prev) => prev.map((l) => (
        String(l.id) === String(ladderId) ? { ...l, ...updated } : l
      )));
    } catch (err) {
      setError(err.message || "Action failed");
    } finally {
      setActionId("");
    }
  };

  const handleRegister = (ladderId) => {
    const ladder = ladders.find((entry) => String(entry.id) === String(ladderId));
    if (ladder?.isOverCapacity && !ladder?.hasJoined) {
      setCapacityConfirmLadderId(ladderId);
      return;
    }
    runAction(ladderId, "register");
  };

  const confirmCapacityRegister = () => {
    if (!capacityConfirmLadderId) return;
    const id = capacityConfirmLadderId;
    setCapacityConfirmLadderId(null);
    runAction(id, "register");
  };

  const confirmWithdraw = async () => {
    if (!withdrawConfirmLadderId) return;

    const ladderId = withdrawConfirmLadderId;
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setWithdrawing(true);
      setActionId(`${ladderId}-withdraw`);
      const response = await fetch(`${API_URL}/api/ladders/${ladderId}/withdraw`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to withdraw");
      setWithdrawConfirmLadderId(null);
      navigate("/dashboard?view=leagues");
    } catch (err) {
      setError(err.message || "Failed to withdraw");
      setWithdrawConfirmLadderId(null);
    } finally {
      setWithdrawing(false);
      setActionId("");
    }
  };

  const timeOptions = period === "past" ? meta.pastTimeFilters : meta.upcomingTimeFilters;

  return (
    <DashboardPanel
      title={period === "past" ? COPY.pastLadders : COPY.laddersTitle}
      subtitle={COPY.laddersListSubtitle}
      action={(
        <div className="flex gap-2 flex-wrap">
          {isAdmin && (
            <button
              type="button"
              className="vs-btn-primary"
              onClick={() => navigate(buildLeaguesUrl({ sub: "create" }))}
            >
              {COPY.scheduleLadder}
            </button>
          )}
          <button
            type="button"
            className={period === "upcoming" ? "vs-btn-primary" : "vs-btn-secondary"}
            onClick={() => navigate(buildLeaguesUrl())}
          >
            {COPY.upcomingLadders}
          </button>
          <button
            type="button"
            className={period === "past" ? "vs-btn-primary" : "vs-btn-secondary"}
            onClick={() => navigate(buildLeaguesUrl({ period: "past" }))}
          >
            {COPY.pastLadders}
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
        <LaddersFilters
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

      <LaddersTable
        ladders={ladders}
        events={ladders}
        loading={loading}
        mode={period}
        actionId={actionId}
        isAdmin={isAdmin}
        onRegister={handleRegister}
        onCheckIn={(id) => runAction(id, "check-in")}
        onWithdraw={(id) => setWithdrawConfirmLadderId(id)}
        onTimingRefresh={refreshLaddersSilent}
      />

      <CapacityModal
        open={Boolean(capacityConfirmLadderId)}
        onConfirm={confirmCapacityRegister}
        onCancel={() => setCapacityConfirmLadderId(null)}
      />

      <WithdrawConfirmModal
        open={Boolean(withdrawConfirmLadderId)}
        loading={withdrawing}
        onConfirm={confirmWithdraw}
        onCancel={() => {
          if (!withdrawing) setWithdrawConfirmLadderId(null);
        }}
      />
    </DashboardPanel>
  );
}

export default function DashboardLaddersSection({ showSuccessBanner = false, isAdmin = false }) {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get("eventId") || searchParams.get("ladderId");
  const sub = searchParams.get("sub");
  const period = searchParams.get("period") === "past" ? "past" : "upcoming";

  if (sub === "create") {
    return <DashboardCreateLadder />;
  }

  if (eventId && sub === "matches") {
    return <DashboardLadderMatches eventId={eventId} ladderId={eventId} />;
  }

  if (eventId && sub === "participants") {
    return <DashboardLadderParticipants eventId={eventId} ladderId={eventId} isAdmin={isAdmin} />;
  }

  if (eventId) {
    return <DashboardLadderDetail eventId={eventId} ladderId={eventId} isAdmin={isAdmin} />;
  }

  return (
    <DashboardLaddersList
      period={period}
      showSuccessBanner={showSuccessBanner}
      isAdmin={isAdmin}
    />
  );
}
