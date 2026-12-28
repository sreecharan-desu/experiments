import { Link, useNavigate } from "react-router-dom";
import { COPY } from "../vinisport/copy";
import { buildTournamentsUrl } from "../../utils/tournamentsRoutes";
import { IconGlobe } from "../icons/Icons";

export default function TournamentsTable({
  tournaments = [],
  loading = false,
  mode = "upcoming",
  isAdmin = false,
}) {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="py-16 text-center text-zinc-500">
        <div className="inline-block animate-spin w-6 h-6 border-2 border-[#15803d] border-t-transparent rounded-full mb-2" />
        <p className="text-sm font-semibold">{COPY.loadingTournaments}</p>
      </div>
    );
  }

  if (tournaments.length === 0) {
    return (
      <div className="py-16 text-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-8">
        <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-3 text-zinc-400">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <h3 className="font-bold text-zinc-900 text-base">{COPY.noTournamentsFound}</h3>
        <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
          {mode === "past"
            ? "No past tournaments found."
            : "No upcoming tournaments scheduled yet. Check back soon or create one."}
        </p>
        {isAdmin && mode === "upcoming" && (
          <button
            type="button"
            onClick={() => navigate(buildTournamentsUrl({ sub: "create" }))}
            className="mt-4 px-4 py-2 bg-[#15803d] hover:bg-[#166534] text-white rounded text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
          >
            + Create tournament
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {tournaments.map((t) => {
        const isUSA = t.country === "USA" || t.country === "United States" || t.country === "U.S.A.";
        const countryCode = isUSA ? "US" : "";
        return (
          <div
            key={t.id}
            className="rounded-lg border border-zinc-200 bg-white p-5 sm:p-6 shadow-sm hover:border-zinc-300 hover:shadow transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            {/* Left: Badge + Details */}
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded bg-[#15803d] text-white font-bold text-base sm:text-lg flex flex-col items-center justify-center shrink-0 border border-[#166534] shadow-sm select-none">
                <span className="leading-none">{t.badgeText || "OPEN"}</span>
                <span className="text-[8px] uppercase font-bold tracking-widest text-emerald-200 mt-0.5">HUB</span>
              </div>

              <div>
                <Link
                  to={buildTournamentsUrl({ tournamentId: t.id })}
                  className="text-lg sm:text-xl font-bold text-zinc-900 font-serif hover:text-[#15803d] transition-colors"
                >
                  {t.name}
                </Link>
                <p className="text-xs sm:text-sm text-zinc-600 font-medium mt-0.5 flex items-center flex-wrap gap-1.5">
                  <span>{t.organizerClub || "Host Club"}</span>
                  {t.location && (
                    <>
                      <span className="text-zinc-300">|</span>
                      <span className="inline-flex items-center gap-1">
                        {countryCode ? (
                          <span className="inline-flex items-center justify-center min-w-[1.25rem] h-4 px-1 rounded bg-zinc-200 text-[9px] font-bold tracking-wide text-zinc-700">
                            {countryCode}
                          </span>
                        ) : (
                          <IconGlobe size={12} className="text-zinc-500" />
                        )}
                        {t.location}
                      </span>
                    </>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-800 font-semibold px-2.5 py-1 rounded border border-zinc-200">
                    <svg className="w-3.5 h-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {t.dateRangeLabel || "Dates upcoming"}
                  </span>
                  <span className="bg-zinc-100 text-zinc-700 font-medium px-2.5 py-1 rounded border border-zinc-200">
                    {COPY.tournamentEventsCount(t.eventsCount || 0)}
                  </span>
                  {t.totalRegisteredPlayers > 0 && (
                    <span className="bg-emerald-50 text-emerald-800 font-medium px-2.5 py-1 rounded border border-emerald-200">
                      {t.totalRegisteredPlayers} registered
                    </span>
                  )}
                  {t.entryFee && (
                    <span className="bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded border border-zinc-200">
                      {t.entryFee}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Action Buttons */}
            <div className="flex items-center gap-2.5 self-start md:self-center shrink-0">
              <Link
                to={buildTournamentsUrl({ tournamentId: t.id })}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
              >
                View Hub
              </Link>
              <Link
                to={buildTournamentsUrl({ tournamentId: t.id, tab: "events" })}
                className="px-3.5 py-2 border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 rounded text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Events ({t.eventsCount || 0})
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
