import { useEffect, useState, useId } from "react";
import { Link, useNavigate } from "react-router-dom";
import TournamentHubHeader from "./TournamentHubHeader";
import TournamentRegulationsModal from "./TournamentRegulationsModal";
import TournamentEnterModal from "./TournamentEnterModal";
import TournamentCategoryGrid from "./TournamentCategoryGrid";
import TournamentTimeline from "./TournamentTimeline";
import IndividualResultsTable from "../dashboard/IndividualResultsTable";
import { LoadingState, DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import { buildTournamentsUrl } from "../../utils/tournamentsRoutes";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { groupPlayersAlphabetically } from "../../utils/tournamentEvents";
import {
  IconFile,
  IconGlobe,
  IconPhone,
  IconMail,
  IconCalendar,
  IconMapPin,
  IconTrophy,
  IconClock,
} from "../icons/Icons";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

export default function DashboardTournamentDetail({
  tournamentId,
  initialTab = "overview",
  isAdmin = false,
  onOpenEvent,
}) {
  const navigate = useNavigate();
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState(initialTab);

  // Modals
  const [showRegulationsModal, setShowRegulationsModal] = useState(false);
  const [showEnterModal, setShowEnterModal] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);

  // Filters for players & events
  const [playerSearch, setPlayerSearch] = useState("");

  const [newEvent, setNewEvent] = useState({
    name: "",
    type: "doubles",
    eventFormat: "fixed_partner_doubles",
    maxParticipants: "64",
    courts: "8",
    durationMinutes: "60",
    entryFee: "$70 1st, $15 addl",
  });
  const [addingEvent, setAddingEvent] = useState(false);
  const addEventNameId = useId();
  const addEventTypeId = useId();
  const addEventFormatId = useId();
  const addEventCapacityId = useId();
  const addEventCourtsId = useId();
  const addEventFeeId = useId();

  const loadTournament = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLoading(true);
      setError("");
      const response = await fetch(`${API_URL}/api/tournaments/${tournamentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok || !data?.tournament) {
        throw new Error(data?.message || "Failed to load tournament details");
      }
      setTournament(data.tournament);
    } catch (err) {
      setError(err.message || "Failed to load tournament");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTournament();
  }, [tournamentId]);

  useEffect(() => {
    if (!initialTab) return;
    const next = initialTab === "seeded" || initialTab === "regulations" ? "overview" : initialTab;
    setActiveTab(next);
  }, [initialTab]);

  const handleTabChange = (tabId) => {
    // Seeded entries removed from hub tabs — bounce to events
    const next = tabId === "seeded" || tabId === "regulations" ? "overview" : tabId;
    setActiveTab(next);
    navigate(buildTournamentsUrl({ tournamentId, tab: next }), { replace: true });
  };

  const canEnter = !isAdmin; // admins manage; players enter (same as ladders)

  const handleEnter = () => {
    if (!canEnter) return;
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/signin");
      return;
    }
    setShowEnterModal(true);
  };

  const handleToggleFavorite = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const response = await fetch(`${API_URL}/api/tournaments/${tournamentId}/favorite`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (data?.success) {
      setTournament((prev) => (prev ? {
        ...prev,
        isFavorited: data.isFavorited,
        favoriteCount: data.favoriteCount,
      } : prev));
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setAddingEvent(true);
      const response = await fetch(`${API_URL}/api/tournaments/${tournamentId}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newEvent),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to add event");
      setShowAddEventModal(false);
      setNewEvent({
        name: "",
        type: "doubles",
        eventFormat: "fixed_partner_doubles",
        maxParticipants: "64",
        courts: "8",
        durationMinutes: "60",
        entryFee: "$70 1st, $15 addl",
      });
      loadTournament();
    } catch (err) {
      alert(err.message || "Failed to add event");
    } finally {
      setAddingEvent(false);
    }
  };

  const formatDateLabel = (d) => {
    if (!d) return "TBD";
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return "TBD";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) return <LoadingState message="Loading tournament details..." />;
  if (error || !tournament) {
    return (
      <DataUnavailable
        title="Tournament unavailable"
        message={error || "Could not load tournament."}
        onRetry={loadTournament}
      />
    );
  }

  const events = tournament.events || [];
  const players = tournament.players || [];
  const matches = tournament.matches || [];
  const seededEntries = tournament.seededEntries || [];
  const venue = tournament.venue || {};
  const org = tournament.organization || {};
  const contact = tournament.contact || {};
  const timeline = tournament.timeline || {};

  const fullVenueAddress = [venue.address, venue.city, venue.state, venue.zipCode, venue.country].filter(Boolean).join(", ");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullVenueAddress || "Snoqualmie WA")}`;

  const filteredPlayers = players.filter((p) => {
    if (!playerSearch) return true;
    const q = playerSearch.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      String(p.playerId || "").includes(q) ||
      (p.events || []).some((ev) => ev.toLowerCase().includes(q))
    );
  });

  return (
    <div className="vs-tournament-hub space-y-6">
      {/* Top Banner & Tabs */}
      <TournamentHubHeader
        tournament={tournament}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onEnter={handleEnter}
        onToggleFavorite={handleToggleFavorite}
        isFavorited={tournament.isFavorited}
        favoriteCount={tournament.favoriteCount}
        showEnter={canEnter && tournament.status !== "completed"}
      />

      {/* Tab 1: Overview */}
      {activeTab === "overview" && (
        <>
        {tournament.status === "completed" && (
          <div className="rounded-md border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-sm text-[#14532d]">
            <strong className="font-semibold">This tournament is finished.</strong>{" "}
            All events below are complete — open an event for full ladder-style results, or use the Matches tab.
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Timeline, Stats, Categories, Regulations Preview */}
          <div className="lg:col-span-2 space-y-6">
            <div className="ts-panel">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex flex-col gap-2 sm:w-36 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTabChange("events")}
                    className="rounded-md bg-[#15803d] text-white px-4 py-4 text-left hover:bg-[#166534] transition-colors"
                  >
                    <div className="text-xs font-semibold uppercase tracking-wide text-white/80">Events</div>
                    <div className="text-3xl font-bold mt-1">{events.length}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange("players")}
                    className="rounded-md bg-[#15803d] text-white px-4 py-4 text-left hover:bg-[#166534] transition-colors"
                  >
                    <div className="text-xs font-semibold uppercase tracking-wide text-white/80">Entries</div>
                    <div className="text-3xl font-bold mt-1">{players.length || tournament.totalRegisteredPlayers || 0}</div>
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <TournamentTimeline timeline={tournament.timeline || {}} tournament={tournament} />
                </div>
              </div>
            </div>

            <div className="ts-panel space-y-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-zinc-400">General information</div>
              <div className="border-t border-zinc-100 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-zinc-900">Categories &amp; events</h2>
                  <button
                    type="button"
                    onClick={() => setShowRegulationsModal(true)}
                    className="ts-link"
                  >
                    View regulations
                  </button>
                </div>
                <div className="ts-gi-row">
                  <div className="ts-gi-label">Events</div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-zinc-400 mb-2">
                      Last changed:{" "}
                      {(() => {
                        const raw =
                          tournament.updatedAt ||
                          tournament.createdAt ||
                          events.reduce((latest, ev) => {
                            const t = ev.updatedAt || ev.createdAt;
                            if (!t) return latest;
                            const d = new Date(t);
                            if (Number.isNaN(d.getTime())) return latest;
                            return !latest || d > latest ? d : latest;
                          }, null);
                        if (!raw) return "—";
                        const d = raw instanceof Date ? raw : new Date(raw);
                        if (Number.isNaN(d.getTime())) return "—";
                        return d.toLocaleString(undefined, {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                      })()}
                    </div>
                    <TournamentCategoryGrid
                      events={events}
                      showCounts={false}
                      showHeaderCodes
                      onSelectEvent={(ev) => onOpenEvent ? onOpenEvent(ev.id) : navigate(buildLeaguesUrl({ eventId: ev.id }))}
                    />
                  </div>
                </div>
                <div className="ts-gi-row">
                  <div className="ts-gi-label">Regulations</div>
                  <div>
                    <button type="button" onClick={() => setShowRegulationsModal(true)} className="ts-link">
                      View regulations
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Regulations & Prospectus Card */}
            <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-zinc-900 font-serif">Tournament Regulations & Rules</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">Eligibility, formats, scoring, fee coverage, and parking.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRegulationsModal(true)}
                  className="px-3.5 py-1.5 border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 rounded text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <IconFile size={14} className="text-zinc-600" />
                    Full Prospectus
                  </span>
                </button>
              </div>

              <div className="bg-zinc-50 rounded p-4 border border-zinc-200 text-xs text-zinc-700 space-y-2">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                  <span className="font-semibold text-zinc-500">Format:</span>
                  <span className="font-bold text-zinc-900">Main Draw + Consolation Draw (Best of 3 to 21 / Consolation 1 to 21)</span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                  <span className="font-semibold text-zinc-500">Participation Limit:</span>
                  <span className="font-bold text-zinc-900">Max 3 events per player</span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                  <span className="font-semibold text-zinc-500">Entry Fees:</span>
                  <span className="font-bold text-[#15803d]">$70 1st event · $15 each additional event</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-semibold text-zinc-500">Included Amenities:</span>
                  <span className="font-medium text-zinc-800">Tournament T-shirt, Trophies, Snacks, AS30 Feather Shuttles</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Organization, Venue & Contact Cards */}
          <div className="space-y-6">
            {/* Enter / manage CTA Card */}
            <div className="bg-[#18181b] text-white rounded-lg p-6 shadow-sm border border-zinc-800 space-y-3">
              <span className="inline-block px-2 py-0.5 rounded bg-[#15803d] text-[10px] font-bold uppercase tracking-wider text-white">
                {tournament.status === "completed" ? "Completed" : isAdmin ? "Admin" : "Registration Open"}
              </span>
              <h3 className="text-lg font-bold tracking-tight font-serif text-white">
                {tournament.status === "completed"
                  ? tournament.name
                  : isAdmin
                    ? tournament.name
                    : `Enter ${tournament.name}`}
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {tournament.status === "completed"
                  ? "This tournament is finished. Browse events below for results and draws."
                  : isAdmin
                    ? "You are managing this tournament. Players enter from their own accounts — use Events to open draws, check-in, and grouping."
                    : "Enter online for up to 3 events. Fixed partner doubles with automatic fee calculation."}
              </p>
              {tournament.status === "completed" ? (
                <button
                  type="button"
                  onClick={() => handleTabChange("matches")}
                  className="w-full py-2.5 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs uppercase tracking-wider rounded border border-[#166534] shadow-sm transition-colors"
                >
                  VIEW RESULTS →
                </button>
              ) : isAdmin ? (
                <button
                  type="button"
                  onClick={() => handleTabChange("events")}
                  className="w-full py-2.5 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs uppercase tracking-wider rounded border border-[#166534] shadow-sm transition-colors"
                >
                  MANAGE EVENTS →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEnter}
                  className="w-full py-2.5 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs uppercase tracking-wider rounded border border-[#166534] shadow-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>{tournament.isRegistered ? "UPDATE ENTRY" : COPY.enterTournament}</span>
                </button>
              )}
            </div>

            {/* Organization Card */}
            <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Organization</h3>
              <div className="font-bold text-zinc-900 text-sm sm:text-base font-serif">
                {org.name || tournament.organizerClub || "TBD"}
              </div>
              {org.website && (
                <a
                  href={`https://${org.website.replace(/^https?:\/\//, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#15803d] hover:underline font-semibold block"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <IconGlobe size={14} />
                    {org.website}
                  </span>
                </a>
              )}
            </div>

            {/* Venue Card */}
            <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Venue & Courts</h3>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-1"
                >
                  <span>Route</span>
                  <span>↗</span>
                </a>
              </div>

              <div className="font-bold text-zinc-900 text-sm sm:text-base font-serif">
                {venue.name || tournament.location || "TBD"}
              </div>

              <div className="text-xs text-zinc-600 space-y-1">
                {venue.address && <div>{venue.address}</div>}
                {(venue.city || venue.state || venue.zipCode) && (
                  <div>{[venue.city, venue.state, venue.zipCode].filter(Boolean).join(", ")}</div>
                )}
                <div>{venue.country || "U.S.A."}</div>
              </div>

              {(venue.phone || venue.email) && (
                <div className="pt-2 border-t border-zinc-100 text-xs text-zinc-600 space-y-1">
                  {venue.phone && (
                    <div className="inline-flex items-center gap-1.5">
                      <IconPhone size={14} className="text-zinc-500" />
                      <span>Phone: {venue.phone}</span>
                    </div>
                  )}
                  {venue.email && (
                    <div className="inline-flex items-center gap-1.5">
                      <IconMail size={14} className="text-zinc-500" />
                      <span>Email: {venue.email}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Contact Person Card */}
            <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Contact Person</h3>
              <div className="font-bold text-zinc-900 text-sm sm:text-base font-serif">
                {contact.name || "Praveen Paul"}
              </div>
              <div className="text-xs text-zinc-600 space-y-1">
                {contact.phone && (
                  <div className="inline-flex items-center gap-1.5">
                    <IconPhone size={14} className="text-zinc-500" />
                    <span>Phone: {contact.phone}</span>
                  </div>
                )}
                {contact.email && (
                  <div className="inline-flex items-center gap-1.5">
                    <IconMail size={14} className="text-zinc-500" />
                    <span>Email: {contact.email}</span>
                  </div>
                )}
              </div>
            </div>

            {isAdmin && (
              <div className="bg-zinc-50 rounded-lg border border-zinc-200 p-5 space-y-3">
                <h4 className="text-xs font-bold uppercase text-zinc-700">Admin Actions</h4>
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(true)}
                  className="w-full py-2 px-3 bg-[#15803d] hover:bg-[#166534] text-white rounded text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
                >
                  + Add Event
                </button>
              </div>
            )}
          </div>
        </div>
        </>
      )}

      {/* Tab 2: Events */}
      {activeTab === "events" && (
        <div className="ts-panel space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">Events</h2>
              <p className="text-xs text-zinc-500 mt-0.5">Event names open the existing ladder/event page (draws, check-in, grouping).</p>
            </div>
            <div className="flex items-center gap-2">
              {canEnter && (
                <button type="button" onClick={handleEnter} className="ts-btn-primary">
                  {tournament.isRegistered ? "Update entry" : "Enter tournament"}
                </button>
              )}
              {isAdmin && (
                <button type="button" onClick={() => setShowAddEventModal(true)} className="ts-btn-ghost">
                  Add event
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="ts-events-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Draws</th>
                  <th>Entries</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-zinc-500 py-8 text-center">No events yet.</td>
                  </tr>
                ) : (
                  events.map((ev) => (
                    <tr key={ev.id}>
                      <td>
                        <button
                          type="button"
                          className="ts-link font-medium text-left"
                          onClick={() => onOpenEvent ? onOpenEvent(ev.id) : navigate(buildLeaguesUrl({ eventId: ev.id }))}
                        >
                          {ev.leagueName || ev.name}
                        </button>
                      </td>
                      <td className="text-zinc-600">
                        <button
                          type="button"
                          className="ts-link"
                          onClick={() => onOpenEvent ? onOpenEvent(ev.id) : navigate(buildLeaguesUrl({ eventId: ev.id, sub: "matches" }))}
                        >
                          Main + consolation
                        </button>
                      </td>
                      <td className="tabular-nums text-zinc-700">
                        {ev.joinedCount || 0} / {ev.maxParticipants || 64}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Draws */}
      {activeTab === "draws" && (
        <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 font-serif">Draws & Brackets</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Table of all scheduled draw brackets and stages across categories.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="vs-table">
              <thead>
                <tr>
                  <th>Draw</th>
                  <th>Size</th>
                  <th>Type</th>
                  <th>Stage</th>
                  <th>Consolation</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="font-bold text-zinc-900">
                      {ev.leagueName || ev.name} - Main Draw
                    </td>
                    <td className="text-xs font-semibold text-zinc-700">
                      {ev.maxParticipants || 64}
                    </td>
                    <td className="text-xs text-zinc-600">
                      Knock out
                    </td>
                    <td className="text-xs text-zinc-600">
                      Main
                    </td>
                    <td className="text-xs font-semibold text-emerald-700">
                      Yes
                    </td>
                    <td className="text-right">
                      <Link
                        to={buildLeaguesUrl({ eventId: ev.id, sub: "matches" })}
                        className="px-3 py-1.5 border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 rounded text-xs font-bold uppercase tracking-wider transition-colors inline-block"
                      >
                        Open Bracket
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Matches */}
      {activeTab === "matches" && (
        <div className="space-y-6">
          <div className="ts-panel space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-zinc-900">Tournament Matches</h2>
              <span className="text-xs font-semibold text-zinc-500">
                {matches.filter((m) => !m.isRestRound).length} matches
                {" · "}
                {matches.filter((m) => m.status === "completed" && !m.isRestRound).length} completed
              </span>
            </div>
            <p className="text-xs text-zinc-500">Same tabular results view as ladders, per event.</p>
          </div>

          {events.length === 0 ? (
            <div className="ts-panel py-12 text-center text-zinc-500 text-sm">No events in this tournament yet.</div>
          ) : events.every((ev) => !(ev.matches || []).length && !(ev.individualResults?.teams || []).length) ? (
            <div className="ts-panel py-12 text-center text-zinc-500 text-sm">
              Matches have not been generated yet. Open an event to run the ladder schedule.
            </div>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="ts-panel space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-zinc-900">{ev.leagueName || ev.name}</h3>
                  <button
                    type="button"
                    className="ts-link text-xs"
                    onClick={() => onOpenEvent ? onOpenEvent(ev.id) : navigate(buildLeaguesUrl({ eventId: ev.id }))}
                  >
                    Open event
                  </button>
                </div>
                {ev.individualResults?.teams?.length ? (
                  <IndividualResultsTable individualResults={ev.individualResults} />
                ) : (
                  <p className="text-xs text-zinc-500">No scored results for this event yet.</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 5: Players */}
      {activeTab === "players" && (
        <div className="ts-panel space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">Players</h2>
              <p className="text-xs text-zinc-500 mt-0.5">{players.length} entered · alphabetical by last name</p>
            </div>
            <div className="w-full sm:w-64">
              <input
                type="text"
                placeholder="Search players…"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-zinc-300 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>
          </div>

          {filteredPlayers.length === 0 ? (
            <p className="py-12 text-center text-zinc-500 text-sm">No players match the search.</p>
          ) : (
            <div className="overflow-x-auto border border-zinc-100 rounded-md">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-zinc-50 text-left text-[11px] uppercase tracking-wide text-zinc-500">
                    <th className="px-3 py-2 font-semibold">Player</th>
                    <th className="px-3 py-2 font-semibold w-24">Member</th>
                    <th className="px-3 py-2 font-semibold">Events</th>
                  </tr>
                </thead>
                <tbody>
                  {groupPlayersAlphabetically(filteredPlayers).flatMap((group) => [
                    <tr key={`h-${group.letter}`} className="bg-zinc-50/80">
                      <td colSpan={3} className="px-3 py-1.5 text-xs font-bold text-[#15803d]">{group.letter}</td>
                    </tr>,
                    ...group.players.map((p, idx) => (
                      <tr key={p.userId || `${group.letter}-${idx}`} className="border-t border-zinc-100 hover:bg-zinc-50/60">
                        <td className="px-3 py-2.5 font-medium text-zinc-900">{p.displayName || p.name}</td>
                        <td className="px-3 py-2.5 text-xs font-mono text-zinc-500">{p.playerId != null ? `#${p.playerId}` : "—"}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {(Array.isArray(p.events) ? p.events : []).map((ev) => (
                              <span key={ev} className="inline-flex px-2 py-0.5 rounded-full bg-[#f0fdf4] text-[#14532d] text-[11px] font-semibold border border-[#bbf7d0]">
                                {ev}
                              </span>
                            ))}
                            {!(p.events || []).length && <span className="text-xs text-zinc-400">—</span>}
                          </div>
                        </td>
                      </tr>
                    )),
                  ])}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Seeded Entries (removed from hub — kept as no-op redirect target) */}
      {activeTab === "seeded" && (
        <div className="ts-panel text-sm text-zinc-600">
          Seeded entries are not shown in this hub. Use Draws or open an event for seeding.
        </div>
      )}

      {/* Tab 7: Regulations */}
      {activeTab === "regulations" && (
        <div className="bg-white rounded-lg border border-zinc-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#15803d]">Official Tournament Prospectus</div>
              <h2 className="text-2xl font-bold text-zinc-900 font-serif tracking-tight">{tournament.name} Regulations</h2>
            </div>
            {canEnter && (
              <button
                type="button"
                onClick={handleEnter}
                className="px-4 py-2 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs uppercase tracking-wider rounded shadow-sm transition-all self-start sm:self-auto flex items-center gap-1.5"
              >
                <span>{COPY.enterTournament}</span>
              </button>
            )}
          </div>

          <div className="space-y-6 text-sm text-zinc-700 leading-relaxed divide-y divide-zinc-100">
            {/* Section: Tournament Dates & Location */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                  <IconCalendar size={14} className="text-zinc-500" />
                  TOURNAMENT DATES
                </span>
                <div className="font-bold text-zinc-900 whitespace-pre-line text-sm">
                  {tournament.regulations?.datesText || tournament.dateRangeLabel || "09/26/26, Saturday\n09/27/26, Sunday"}
                </div>
              </div>

              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                  <IconMapPin size={14} className="text-zinc-500" />
                  LOCATION
                </span>
                <div className="font-bold text-zinc-900 whitespace-pre-line text-sm">
                  {tournament.regulations?.locationText || [venue.name, venue.address, [venue.city, venue.state, venue.zipCode].filter(Boolean).join(", ")].filter(Boolean).join("\n") || "TBD"}
                </div>
              </div>
            </div>

            {/* Section: Prize & Schedule */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5 mb-1">
                  <IconTrophy size={14} className="text-zinc-500" />
                  PRIZE
                </span>
                <span className="font-semibold text-zinc-800">{tournament.regulations?.prizeText || "TBD"}</span>
              </div>
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5 mb-1">
                  <IconClock size={14} className="text-zinc-500" />
                  SCHEDULE
                </span>
                <span className="font-semibold text-zinc-800">{tournament.regulations?.scheduleText || "TBD"}</span>
              </div>
            </div>

            {/* Section: Milestone Deadlines */}
            <div className="pt-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Deadlines & Key Posting Dates</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-zinc-600 block mb-0.5">ENTRY DEADLINE DATE</span>
                  <span className="font-bold text-zinc-900 text-xs sm:text-sm">
                    {tournament.regulations?.entryDeadlineText || "TBD"}
                  </span>
                </div>
                <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-zinc-600 block mb-0.5">WITHDRAWAL DATE</span>
                  <span className="font-bold text-zinc-900 text-xs sm:text-sm">
                    {tournament.regulations?.withdrawalDeadlineText || "TBD"}
                  </span>
                </div>
                <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-zinc-600 block mb-0.5">DRAW POSTING DATE</span>
                  <span className="font-semibold text-zinc-800 text-xs sm:text-sm">
                    {tournament.regulations?.drawPostingText || "TBD"}
                  </span>
                </div>
                <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-zinc-600 block mb-0.5">SCHEDULE POSTING DATE</span>
                  <span className="font-semibold text-zinc-800 text-xs sm:text-sm">
                    {tournament.regulations?.schedulePostingText || "TBD"}
                  </span>
                </div>
              </div>
            </div>

            {/* Section: Participation Limit */}
            <div className="pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">PARTICIPATION LIMIT</h3>
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 whitespace-pre-line text-zinc-900 font-bold text-sm">
                {tournament.regulations?.participationLimitText || "Max Total events/Player: 3\nMax Singles/Player: 3\nMax Doubles/Player: 3\nMax Mixed/Player: 3"}
              </div>
            </div>

            {/* Section: Tournament Format */}
            <div className="pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">TOURNAMENT FORMAT</h3>
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 whitespace-pre-line text-zinc-800 text-xs sm:text-sm leading-relaxed">
                {tournament.regulations?.formatText || "Main Draw + Consolation Draw — details set by the organizer."}
              </div>
            </div>

            {/* Section: Rules */}
            <div className="pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">RULES</h3>
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 whitespace-pre-line text-zinc-800 text-xs sm:text-sm leading-relaxed">
                {tournament.regulations?.rulesText || "- Consolation matches will be limited to one game to 21 points.\n- Players registering in an OPEN event are not allowed to register for the same event in the Semi-Competitive category. Eg: Player registered in Open MS are not allowed to register in Semi-Competitive MS.\n- Both partners must enter and pay their respective entry fees by the entry deadline, otherwise the entry will be removed."}
              </div>
            </div>

            {/* Section: Entry Fees & Coverage */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">ENTRY FEES</h3>
                <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded text-emerald-950 font-bold whitespace-pre-line text-sm">
                  {tournament.regulations?.entryFeesText || "1st event - $70\nAdditional events - $15/event"}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">ENTRY FEES COVER</h3>
                <div className="p-4 bg-zinc-50 border border-zinc-200 rounded text-zinc-800 whitespace-pre-line text-xs sm:text-sm">
                  {tournament.regulations?.entryFeesCoverText || "- Tournament T-shirt\n- Trophies/ Prizes\n- Snacks\n- Raffle Ticket\n- Birdies (Yonex AS30)"}
                </div>
              </div>
            </div>

            {/* Section: Age Eligibility */}
            <div className="pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">AGE ELIGIBILITY</h3>
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 whitespace-pre-line text-zinc-800 text-xs sm:text-sm leading-relaxed">
                {tournament.regulations?.ageEligibilityText || "Age eligibility rules are set by the organizer."}
              </div>
            </div>

            {/* Section: Sponsors */}
            <div className="pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">SPONSORS</h3>
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 text-zinc-800 text-xs sm:text-sm">
                {tournament.regulations?.sponsorsText || "TBD"}
              </div>
            </div>

            {/* Section: Parking */}
            <div className="pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">PARKING</h3>
              <div className="p-4 bg-zinc-50 rounded border border-zinc-200 text-zinc-800 text-xs sm:text-sm leading-relaxed">
                {tournament.regulations?.parkingText || "Free to park in any parking lots in front of the building, there is some additional space available behind the building as well. Street Parking also available after the railway post."}
              </div>
            </div>

            {/* Section: Accident Waiver and Liability */}
            <div className="pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                ACCIDENT WAIVER AND PUBLICITY RELEASE OF LIABILITY
              </h3>
              <div className="p-4 bg-zinc-50 border border-zinc-200 rounded text-zinc-700 text-xs leading-relaxed whitespace-pre-line">
                {tournament.regulations?.waiverText || "Waiver text is set by the organizer."}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Regulations Modal */}
      {showRegulationsModal && (
        <TournamentRegulationsModal
          tournament={tournament}
          onClose={() => setShowRegulationsModal(false)}
        />
      )}

      {/* Online Entry Modal */}
      {showEnterModal && canEnter && (
        <TournamentEnterModal
          tournament={tournament}
          onClose={() => setShowEnterModal(false)}
          onSuccess={(updatedTournament) => {
            setTournament(updatedTournament);
          }}
        />
      )}

      {/* Add Event Modal (Admin only) */}
      {showAddEventModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded max-w-lg w-full p-6 shadow-xl border border-zinc-200 space-y-4">
            <h3 className="text-lg font-bold text-zinc-900 font-serif">Add Event to Tournament</h3>
            <form onSubmit={handleAddEvent} className="space-y-4 text-sm">
              <div>
                <label htmlFor={addEventNameId} className="block font-semibold text-zinc-700 mb-1">Event Name</label>
                <input
                  id={addEventNameId}
                  type="text"
                  required
                  placeholder="e.g. Open MS or Semi-Competitive MD"
                  value={newEvent.name}
                  onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded border-zinc-300 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor={addEventTypeId} className="block font-semibold text-zinc-700 mb-1">Event Type</label>
                  <select
                    id={addEventTypeId}
                    value={newEvent.type}
                    onChange={(e) => setNewEvent({ ...newEvent, type: e.target.value })}
                    className="w-full px-3 py-2 border rounded border-zinc-300 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                  >
                    <option value="single">Singles</option>
                    <option value="doubles">Doubles</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={addEventFormatId} className="block font-semibold text-zinc-700 mb-1">Format</label>
                  <select
                    id={addEventFormatId}
                    value={newEvent.eventFormat}
                    onChange={(e) => setNewEvent({ ...newEvent, eventFormat: e.target.value })}
                    className="w-full px-3 py-2 border rounded border-zinc-300 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                  >
                    <option value="fixed_partner_doubles">Fixed Partner Doubles</option>
                    <option value="standard_doubles_mixer">Doubles Round Robin</option>
                    <option value="rotary_doubles_mixer">Rotating Partners</option>
                    <option value="standard_singles_mixer">Singles Round Robin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor={addEventCapacityId} className="block font-semibold text-zinc-700 mb-1">Max Entries</label>
                  <input
                    id={addEventCapacityId}
                    type="number"
                    value={newEvent.maxParticipants}
                    onChange={(e) => setNewEvent({ ...newEvent, maxParticipants: e.target.value })}
                    className="w-full px-3 py-2 border rounded border-zinc-300 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                  />
                </div>
                <div>
                  <label htmlFor={addEventCourtsId} className="block font-semibold text-zinc-700 mb-1">Courts</label>
                  <input
                    id={addEventCourtsId}
                    type="number"
                    value={newEvent.courts}
                    onChange={(e) => setNewEvent({ ...newEvent, courts: e.target.value })}
                    className="w-full px-3 py-2 border rounded border-zinc-300 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                  />
                </div>
                <div>
                  <label htmlFor={addEventFeeId} className="block font-semibold text-zinc-700 mb-1">Entry Fee</label>
                  <input
                    id={addEventFeeId}
                    type="text"
                    value={newEvent.entryFee}
                    onChange={(e) => setNewEvent({ ...newEvent, entryFee: e.target.value })}
                    className="w-full px-3 py-2 border rounded border-zinc-300 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(false)}
                  className="px-4 py-2 border border-zinc-300 rounded text-xs font-bold uppercase tracking-wider text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingEvent}
                  className="px-4 py-2 bg-[#15803d] hover:bg-[#166534] text-white rounded text-xs font-bold uppercase tracking-wider"
                >
                  {addingEvent ? "Adding..." : "Add Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
