export function buildTournamentsUrl({ period, tournamentId, tab, eventId, sub } = {}) {
  const params = new URLSearchParams({ view: "tournaments" });
  if (period) params.set("period", period);
  if (tournamentId) params.set("tournamentId", tournamentId);
  if (tab) params.set("tab", tab);
  if (eventId) params.set("eventId", eventId);
  if (sub) params.set("sub", sub);
  return `/dashboard?${params.toString()}`;
}
