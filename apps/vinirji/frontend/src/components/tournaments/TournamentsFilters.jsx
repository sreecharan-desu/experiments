export default function TournamentsFilters({
  region = "all",
  onRegionChange,
}) {
  return (
    <div className="vs-filter-row mb-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-zinc-500">
        Filter the list below by region. Use Upcoming / Past above to switch views.
      </p>
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Region</span>
        <select
          value={region}
          onChange={(e) => onRegionChange?.(e.target.value)}
          className="px-2.5 py-1.5 text-xs font-medium border border-zinc-300 rounded-md bg-white text-zinc-800 focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
          aria-label="Filter by region"
        >
          <option value="all">All regions</option>
          <option value="seattle">Seattle, WA</option>
          <option value="boston">Boston, MA</option>
          <option value="other">Other regions</option>
        </select>
      </div>
    </div>
  );
}
