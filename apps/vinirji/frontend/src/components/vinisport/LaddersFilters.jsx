export default function LaddersFilters({
  timeFilter,
  regionFilter,
  onTimeChange,
  onRegionChange,
  timeOptions = [],
  regionOptions = [],
  loading = false,
}) {
  if (loading) {
    return <p className="text-sm text-gray-500 mb-4">Loading filters...</p>;
  }

  if (!timeOptions.length && !regionOptions.length) {
    return null;
  }

  return (
    <div className="mb-4">
      {timeOptions.length > 0 && (
        <div className="vs-filter-row">
          {timeOptions.map((option) => (
            <label key={option.value} className="vs-filter-label">
              <input
                type="radio"
                name="timeFilter"
                value={option.value}
                checked={timeFilter === option.value}
                onChange={() => onTimeChange(option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      )}
      {regionOptions.length > 0 && (
        <div className="vs-filter-row">
          {regionOptions.map((option) => (
            <label key={option.value} className="vs-filter-label">
              <input
                type="radio"
                name="regionFilter"
                value={option.value}
                checked={regionFilter === option.value}
                onChange={() => onRegionChange(option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
