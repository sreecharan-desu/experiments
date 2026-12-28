import { useState } from "react";
import { COPY } from "../vinisport/copy";
import { IconGlobe } from "../icons/Icons";

export default function TournamentHubHeader({
  tournament,
  activeTab,
  onTabChange,
  onEnter,
  onToggleFavorite,
  isFavorited,
  favoriteCount = 0,
  showEnter = true,
}) {
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const handleFavoriteClick = async () => {
    if (favoriteLoading || !onToggleFavorite) return;
    setFavoriteLoading(true);
    try {
      await onToggleFavorite();
    } finally {
      setFavoriteLoading(false);
    }
  };

  // TS order: Overview | Matches | Players | Draws | Events (no Seeded entries)
  const tabs = [
    { id: "overview", label: COPY.tabOverview },
    { id: "matches", label: COPY.tabMatches },
    { id: "players", label: COPY.tabPlayers },
    { id: "draws", label: COPY.tabDraws },
    { id: "events", label: COPY.tabEvents },
  ];

  const badgeText =
    tournament?.badgeText ||
    (tournament?.name ? tournament.name.slice(0, 4).toUpperCase() : "EVENT");
  const isUSA =
    tournament?.country === "USA" ||
    tournament?.country === "United States" ||
    tournament?.country === "U.S.A.";
  const countryCode = isUSA ? "US" : "";

  return (
    <header className="rounded-lg overflow-hidden mb-6 shadow-sm border border-[#166534]">
      {/* Bright blue tournament banner */}
      <div className="bg-[#15803d] text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded bg-white/15 text-white font-bold text-lg sm:text-xl flex flex-col items-center justify-center shrink-0 border border-white/30 select-none">
            <span className="leading-none tracking-tight">{badgeText}</span>
            <span className="text-[8px] uppercase tracking-widest text-white/80 font-bold mt-1">OPEN</span>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {tournament?.name || "Tournament Championship"}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/90 mt-1 flex items-center flex-wrap gap-1.5">
              <span>{tournament?.organizerClub || tournament?.organization?.name || "Host Club"}</span>
              {tournament?.location && (
                <>
                  <span className="text-white/50">|</span>
                  <span className="inline-flex items-center gap-1">
                    {countryCode ? (
                      <span className="inline-flex items-center justify-center min-w-[1.25rem] h-4 px-1 rounded bg-white/20 text-[9px] font-bold tracking-wide">
                        {countryCode}
                      </span>
                    ) : (
                      <IconGlobe size={12} className="text-white/80" />
                    )}
                    {tournament.location}
                  </span>
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-white/95 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                {tournament?.dateRangeLabel || "Dates upcoming"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-center">
          <button
            type="button"
            onClick={handleFavoriteClick}
            disabled={favoriteLoading}
            className={`px-3.5 py-2 rounded text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 border border-white/40 ${
              isFavorited ? "bg-white/20 text-white" : "bg-transparent hover:bg-white/15 text-white"
            }`}
          >
            <svg
              className={`w-3.5 h-3.5 ${isFavorited ? "fill-current text-white" : "fill-none"}`}
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
            <span>{isFavorited ? COPY.favoritedTournament : COPY.favoriteTournament}</span>
            {favoriteCount > 0 && <span className="text-[10px] text-white/70">({favoriteCount})</span>}
          </button>

          {showEnter && (
            <button
              type="button"
              onClick={onEnter}
              className="px-4 py-2 rounded bg-[#15803d] hover:bg-[#166534] active:bg-[#14532d] text-white font-bold text-xs uppercase tracking-wider shadow-sm border border-[#166534] transition-colors flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
              <span>{tournament?.isRegistered ? "UPDATE ENTRY" : COPY.enterTournament}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 px-3 sm:px-4 overflow-x-auto bg-[#f0fdf4] border-t border-[#bbf7d0] text-xs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-3.5 py-2.5 font-semibold whitespace-nowrap transition-colors rounded-t-md mt-1 ${
                isActive
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-600 hover:text-zinc-900 hover:bg-white/60"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
