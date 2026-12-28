
function parseEventLabel(rawName = "") {
  const name = String(rawName || "").trim();
  const codes = new Set(["MS", "WS", "MD", "WD", "XD", "BS", "GS", "BD", "GD"]);
  const tokens = name.replace(/,/g, " ").split(/\s+/).filter(Boolean);
  let code = "";
  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const key = tokens[i].toUpperCase();
    if (codes.has(key)) {
      code = key;
      tokens.splice(i, 1);
      break;
    }
  }
  let category = tokens.join(" ").trim() || "Other";
  if (/^open/i.test(category)) {
    const rest = category.replace(/^open\s*/i, "").trim();
    category = rest ? `OPEN ${rest}` : "OPEN";
  }
  return { category, code };
}

const { mapEventSummary, mapLeagueForUser } = require("./leagueMapper");
const { buildIndividualResultsForMatches } = require("./matchSchedule");

const formatTournamentDates = (startDate, endDate) => {
  if (!startDate) return "";
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;
  if (Number.isNaN(start.getTime())) return "";

  const startMonth = start.toLocaleDateString("en-US", { month: "short" });
  const startDay = start.getDate();

  if (!end || Number.isNaN(end.getTime())) {
    return `${startMonth} ${startDay}`;
  }

  const endMonth = end.toLocaleDateString("en-US", { month: "short" });
  const endDay = end.getDate();

  if (startMonth === endMonth) {
    return `${startMonth} ${startDay} to ${endDay}`;
  }
  return `${startMonth} ${startDay} to ${endMonth} ${endDay}`;
};

const toPlainDoc = (doc) => {
  if (!doc) return doc;
  if (typeof doc.toObject === "function") return doc.toObject({ depopulate: true });
  if (doc._doc && typeof doc._doc === "object") return { ...doc._doc };
  try {
    return JSON.parse(JSON.stringify(doc));
  } catch (_err) {
    return doc;
  }
};

const mapTournamentSummary = (tournament, currentUserId, options = {}) => {
  const userId = String(currentUserId || "");
  const isAdmin = Boolean(options.isAdmin);
  const eventDocs = Array.isArray(tournament.eventIds) ? tournament.eventIds : [];

  const isFavorited = Array.isArray(tournament.favoritedByUserIds)
    && tournament.favoritedByUserIds.some((id) => String(id) === userId);

  const events = eventDocs.map((event) => {
    if (event && typeof event === "object" && event._id) {
      return mapEventSummary(event, currentUserId, { isAdmin });
    }
    return event;
  });

  const totalRegisteredPlayers = events.reduce((sum, ev) => sum + (ev?.joinedCount || 0), 0);

  const myRegistration = Array.isArray(tournament.playerRegistrations)
    ? tournament.playerRegistrations.find((r) => String(r.userId) === userId) || null
    : null;

  return {
    id: tournament._id,
    name: tournament.name,
    sport: tournament.sport || "badminton",
    organizerClub: tournament.organizerClub || "",
    location: tournament.location || "",
    country: tournament.country || "USA",
    region: tournament.region || "other",
    startDate: tournament.startDate,
    endDate: tournament.endDate,
    dateRangeLabel: formatTournamentDates(tournament.startDate, tournament.endDate),
    registrationStartDate: tournament.registrationStartDate,
    registrationEndDate: tournament.registrationEndDate,
    entryFee: tournament.entryFee || "",
    description: tournament.description || "",
    venueDetails: tournament.venueDetails || "",
    rules: tournament.rules || "",
    badgeText: tournament.badgeText || (tournament.name ? tournament.name.slice(0, 4).toUpperCase() : "EVENT"),
    logoUrl: tournament.logoUrl || "",
    bannerUrl: tournament.bannerUrl || "",
    status: tournament.status || "upcoming",
    timeline: tournament.timeline || {},
    organization: tournament.organization || {},
    venue: tournament.venue || {},
    contact: tournament.contact || {},
    pricing: tournament.pricing || { firstEventFee: null, additionalEventFee: null, currency: "USD" },
    participationLimit: tournament.participationLimit || { maxTotal: 3, maxSingles: 3, maxDoubles: 3, maxMixed: 3 },
    regulations: tournament.regulations || {},
    isFavorited,
    favoriteCount: (tournament.favoritedByUserIds || []).length,
    eventsCount: events.length,
    events,
    totalRegisteredPlayers: totalRegisteredPlayers || (tournament.playerRegistrations || []).length,
    myRegistration,
    isRegistered: Boolean(myRegistration),
    canManage: isAdmin,
    createdAt: tournament.createdAt,
    updatedAt: tournament.updatedAt || tournament.createdAt,
  };
};

const mapTournamentDetail = (tournament, currentUserId, options = {}) => {
  const summary = mapTournamentSummary(tournament, currentUserId, options);
  const eventDocs = Array.isArray(tournament.eventIds) ? tournament.eventIds : [];
  const isAdmin = Boolean(options.isAdmin);

  const detailedEvents = eventDocs.map((event) => {
    if (event && typeof event === "object" && event._id) {
      const mapped = mapLeagueForUser(event, currentUserId, { isAdmin });
      const parsed = parseEventLabel(mapped.leagueName || mapped.name || event.leagueName || "");
      const plainMatches = (mapped.matches || []).map((match) => toPlainDoc(match)).filter(Boolean);
      const individualResults = buildIndividualResultsForMatches(plainMatches);
      return {
        ...mapped,
        matches: plainMatches,
        individualResults,
        category: parsed.category,
        eventCode: parsed.code,
        completedMatchCount: plainMatches.filter((m) => m.status === "completed" && !m.isRestRound).length,
        pendingMatchCount: plainMatches.filter((m) => m.status !== "completed" && !m.isRestRound).length,
      };
    }
    return event;
  });

  // Aggregate all unique registered players across all events
  const playerMap = new Map();
  detailedEvents.forEach((ev) => {
    (ev.joinedUsers || []).forEach((member) => {
      const uId = String(member.userId);
      if (!playerMap.has(uId)) {
        playerMap.set(uId, {
          userId: member.userId,
          name: member.username,
          email: member.email,
          playerId: member.playerId,
          rating: member.rating,
          events: [ev.leagueName || ev.name],
          checkedIn: member.checkedIn,
        });
      } else {
        const existing = playerMap.get(uId);
        if (!existing.events.includes(ev.leagueName || ev.name)) {
          existing.events.push(ev.leagueName || ev.name);
        }
      }
    });
  });

  const players = Array.from(playerMap.values()).sort((a, b) => {
    const aLast = a.name.split(" ").slice(-1)[0] || a.name;
    const bLast = b.name.split(" ").slice(-1)[0] || b.name;
    return aLast.localeCompare(bLast);
  });

  // Aggregate matches across events (plain objects — mongoose subdocs break when spread)
  const allMatches = [];
  detailedEvents.forEach((ev) => {
    (ev.matches || []).forEach((match) => {
      const plain = toPlainDoc(match) || {};
      allMatches.push({
        ...plain,
        eventId: ev.id,
        eventName: ev.leagueName || ev.name,
        sport: ev.sport,
      });
    });
  });
  allMatches.sort((a, b) => (
    String(a.eventName || "").localeCompare(String(b.eventName || ""))
    || (a.eventRound || 1) - (b.eventRound || 1)
    || (a.slotOrder || 0) - (b.slotOrder || 0)
  ));

  return {
    ...summary,
    events: detailedEvents,
    players,
    matches: allMatches,
  };
};

function memberUserId(m) {
  return m.userId ? String(m.userId) : "";
}

module.exports = {
  formatTournamentDates,
  mapTournamentSummary,
  mapTournamentDetail,
};
