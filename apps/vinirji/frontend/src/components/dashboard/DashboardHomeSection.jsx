import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { LoadingState, DataUnavailable } from "../vinisport/DataState";
import { displayValue, formatEventDateTime } from "../vinisport/constants";
import { COPY } from "../vinisport/copy";
import {
  DashboardPanel,
  DashboardSection,
  StatCard,
  ActivityList,
} from "./DashboardPanels";
import RatingsProgressCard from "./RatingsProgressCard";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

const unavailable = "Not available";

export default function DashboardHomeSection({ showSuccessBanner = false, isAdmin = false }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    setLoading(true);
    fetch(`${API_URL}/api/dashboard/summary`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data?.success) throw new Error(data?.message || "Failed to load dashboard");
        setSummary(data.summary);
        setError("");
      })
      .catch((err) => {
        setError(err.message || "Failed to load dashboard");
        setSummary(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading) return <LoadingState message="Loading dashboard..." />;
  if (!summary) {
    return (
      <DataUnavailable
        title="Dashboard unavailable"
        message={error || "Could not load your dashboard data."}
        onRetry={loadSummary}
      />
    );
  }

  const { profile, events, recentActivity, ratingProgress } = summary;

  return (
    <DashboardPanel
      title="Welcome to Vinisport"
      subtitle={COPY.homeDashboardSubtitle}
      action={(
        <div className="vs-dash-action-row">
          {isAdmin && (
            <Link to={buildLeaguesUrl({ sub: "create" })} className="vs-btn-primary">
              {COPY.scheduleLadder}
            </Link>
          )}
          <Link to={buildLeaguesUrl()} className="vs-btn-primary">View ladders</Link>
        </div>
      )}
    >
      {showSuccessBanner && (
        <div className="vs-success-banner mb-4 rounded">{COPY.welcomeBanner}</div>
      )}

      <div className="vs-dash-widgets">
        <section className="vs-dash-widget">
          <h2 className="vs-dash-widget-title">My profile</h2>
          <div className="vs-dash-widget-stats">
            <StatCard
              label="Rating"
              value={profile.rating != null ? String(profile.rating) : unavailable}
              tone="blue"
            />
            <StatCard
              label="Ladders joined"
              value={String(events?.totalJoined ?? 0)}
              tone="green"
            />
          </div>
          <RatingsProgressCard ratingProgress={ratingProgress} />
        </section>

        <section className="vs-dash-widget">
          <h2 className="vs-dash-widget-title">Match stats</h2>
          <div className="vs-dash-widget-body">
            <div className="vs-dash-widget-empty">
              <h3 className="vs-state-title text-base">Data not available</h3>
              <p className="vs-state-message">
                Match tracking is not set up yet. Stats will appear here once match results are recorded.
              </p>
            </div>
          </div>
        </section>

        <section className="vs-dash-widget">
          <h2 className="vs-dash-widget-title">Upcoming ladders</h2>
          <div className="vs-dash-widget-body">
            <ActivityList
              widget
              items={(events?.upcoming || []).slice(0, 3).map((event) => ({
                id: event.id,
                title: displayValue(event.name),
                subtitle: formatEventDateTime(event.eventDate) || unavailable,
                meta: displayValue(event.organizerClub),
              }))}
              emptyTitle="No upcoming ladders"
              emptyMessage={COPY.homeEmptyJoined}
            />
          </div>
        </section>
      </div>

      <DashboardSection title="Recent activity" className="vs-dash-home-recent">
        <ActivityList
          items={recentActivity}
          emptyTitle="No recent activity"
          emptyMessage="Completed ladders and tournaments you joined will show up here."
        />
      </DashboardSection>
    </DashboardPanel>
  );
}

export function ProfileStatisticsSection() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch(`${API_URL}/api/dashboard/summary`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success) setSummary(data.summary);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading statistics..." />;

  const profile = summary?.profile;
  const stats = summary?.matchStats;

  return (
    <div className="vs-profile-card">
      <h2 className="vs-title text-2xl mb-2">Statistics</h2>
      <p className="vs-subtitle mb-6">
        Performance metrics from your live profile and events
      </p>

      <div className="vs-info-grid mb-6">
        <StatCard
          label="Rating"
          value={profile?.rating != null ? String(profile.rating) : unavailable}
          tone="blue"
        />
        <StatCard
          label="Events joined"
          value={String(summary?.events?.totalJoined ?? 0)}
          tone="green"
        />
      </div>

      {summary?.ratingProgress && (
        <div className="mb-6">
          <RatingsProgressCard ratingProgress={summary.ratingProgress} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div className="vs-state-card vs-state-empty py-8">
          <h3 className="vs-state-title text-base">Match statistics unavailable</h3>
          <p className="vs-state-message">
            Wins, losses, win rate, and performance breakdown will appear once match results are tracked in the system.
          </p>
        </div>

        <div className="space-y-3">
          {[
            ["Matches played", stats?.matchesPlayed],
            ["Wins", stats?.wins],
            ["Losses", stats?.losses],
            ["Win rate", stats?.winRate],
            ["Points scored", stats?.pointsScored],
            ["Points conceded", stats?.pointsConceded],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5 sm:px-5 sm:py-4">
              <span className="text-sm text-slate-600">{label}</span>
              <span className="text-sm font-semibold text-slate-900">
                {value == null ? unavailable : value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}