import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import TournamentsFilters from "./TournamentsFilters";
import TournamentsTable from "./TournamentsTable";
import DashboardCreateTournament from "./DashboardCreateTournament";
import DashboardTournamentDetail from "./DashboardTournamentDetail";
import { DashboardPanel } from "../dashboard/DashboardPanels";
import { COPY } from "../vinisport/copy";
import { buildTournamentsUrl } from "../../utils/tournamentsRoutes";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

function PeriodSwitch({ period, onChange }) {
  const options = [
    { value: "upcoming", label: COPY.upcomingTournaments },
    { value: "past", label: COPY.pastTournaments },
  ];
  return (
    <div
      className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5"
      role="tablist"
      aria-label="Tournament list view"
    >
      {options.map((opt) => {
        const active = period === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={
              active
                ? "px-3.5 py-2 rounded-md text-xs font-bold uppercase tracking-wider bg-[#15803d] text-white shadow-sm"
                : "px-3.5 py-2 rounded-md text-xs font-bold uppercase tracking-wider text-zinc-600 hover:text-zinc-900 hover:bg-white"
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function DashboardTournamentsList({ period = "upcoming", isAdmin = false }) {
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [regionFilter, setRegionFilter] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const params = new URLSearchParams({
          period,
          region: regionFilter,
        });

        const response = await fetch(`${API_URL}/api/tournaments?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data?.tournaments)) {
          throw new Error(data?.message || "Failed to load tournaments");
        }
        if (!cancelled) setTournaments(data.tournaments);
      } catch (err) {
        if (!cancelled) setError(err.message || "Unable to load tournaments");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [period, regionFilter]);

  const title = period === "past" ? COPY.pastTournaments : COPY.upcomingTournaments;
  const subtitle =
    period === "past"
      ? "Completed championships and archived hubs."
      : COPY.tournamentsListSubtitle;

  return (
    <DashboardPanel
      title={title}
      subtitle={subtitle}
      action={(
        <PeriodSwitch
          period={period}
          onChange={(next) => navigate(buildTournamentsUrl({ period: next }))}
        />
      )}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bbf7d0] bg-[#f0fdf4] px-2.5 py-1 text-[11px] font-semibold text-[#14532d]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#15803d]" aria-hidden="true" />
          Viewing {period === "past" ? "past" : "upcoming"} tournaments
        </span>
        <span className="text-[11px] text-zinc-500">
          {loading ? "Loading…" : `${tournaments.length} shown`}
        </span>
      </div>

      <TournamentsFilters
        region={regionFilter}
        onRegionChange={setRegionFilter}
      />

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 p-4 text-sm font-medium">
          {error}
        </div>
      )}

      <TournamentsTable
        tournaments={tournaments}
        loading={loading}
        mode={period}
        isAdmin={isAdmin}
      />
    </DashboardPanel>
  );
}

export default function DashboardTournamentsSection({ isAdmin = false }) {
  const [searchParams] = useSearchParams();
  const tournamentId = searchParams.get("tournamentId");
  const tab = searchParams.get("tab") || "overview";
  const sub = searchParams.get("sub");
  const period = searchParams.get("period") === "past" ? "past" : "upcoming";

  if (sub === "create") {
    return <DashboardCreateTournament />;
  }

  if (tournamentId) {
    return (
      <DashboardTournamentDetail
        tournamentId={tournamentId}
        initialTab={tab}
        isAdmin={isAdmin}
      />
    );
  }

  return (
    <DashboardTournamentsList
      period={period}
      isAdmin={isAdmin}
    />
  );
}
