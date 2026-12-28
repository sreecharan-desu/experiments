/**
 * Shared payload builder for POST /api/auth/leagues.
 * Ensures sport/type/format/dates always match what the API validates.
 */
export function formatToLeagueType(eventFormat) {
  return eventFormat === "standard_singles_mixer" ? "single" : "doubles";
}

/**
 * @param {object} input
 * @returns {object} JSON body for POST /api/auth/leagues
 */
export function buildLeagueCreatePayload(input = {}) {
  const eventFormat = String(input.eventFormat || input.ladderFormat || "standard_doubles_mixer").trim();
  const type = String(input.type || formatToLeagueType(eventFormat)).trim().toLowerCase();
  const toIso = (value) => {
    if (!value) return null;
    if (typeof value === "string") return value;
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
    return null;
  };

  const eventDateTime = toIso(input.eventDateTime);
  const registrationStartDate = toIso(input.registrationStartDate);
  const registrationEndDate = toIso(input.registrationEndDate);
  const tournamentStartDate = toIso(input.tournamentStartDate) || eventDateTime;
  const tournamentEndDate = toIso(input.tournamentEndDate) || eventDateTime;

  return {
    leagueName: String(input.leagueName || "").trim(),
    organizerClub: String(input.organizerClub || "").trim(),
    sport: String(input.sport || "badminton").trim().toLowerCase() || "badminton",
    type: type === "single" ? "single" : "doubles",
    eventFormat,
    ladderFormat: String(input.ladderFormat || eventFormat).trim(),
    location: String(input.location || "").trim(),
    region: String(input.region || "other").trim().toLowerCase() || "other",
    courts: Number(input.courts) > 0 ? Number(input.courts) : 4,
    durationMinutes: Number(input.durationMinutes) >= 15 ? Number(input.durationMinutes) : 20,
    maxParticipants: Number(input.maxParticipants) > 0 ? Number(input.maxParticipants) : 24,
    entryFee: String(input.entryFee || "Free").trim() || "Free",
    eventDateTime,
    ladderDateTime: toIso(input.ladderDateTime) || eventDateTime,
    tournamentStartDate,
    tournamentEndDate,
    registrationStartDate,
    registrationEndDate,
    options: input.options || undefined,
  };
}
