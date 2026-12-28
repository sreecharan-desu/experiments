export function buildLeaguesUrl({ period, eventId, ladderId, sub, format, round } = {}) {
  const params = new URLSearchParams({ view: "leagues" });
  if (period) params.set("period", period);
  const id = ladderId || eventId;
  if (id) params.set("eventId", id);
  if (sub) params.set("sub", sub);
  if (format) params.set("format", format);
  if (round) params.set("round", String(round));
  return `/dashboard?${params.toString()}`;
}

export const buildLaddersUrl = buildLeaguesUrl;
