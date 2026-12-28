const { getLadderOptions } = require("./ladderOptions");

const formatLadderDateTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  const month = date.toLocaleDateString("en-US", { month: "short" });
  const day = String(date.getDate()).padStart(2, "0");
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${weekday} ${month} ${day}, ${time}`;
};

const formatEventDateTime = formatLadderDateTime;

const buildDisplayTitle = (league) => {
  const name = String(league.leagueName || "Ladder").trim();
  const location = String(league.location || "").trim();
  const when = formatLadderDateTime(league.eventDateTime || league.ladderDateTime || league.tournamentStartDate);
  const parts = [name];
  if (location) parts.push(location);
  if (when) parts.push(when);
  return parts.join(" · ");
};

const CHECK_IN_WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_DURATION_MS = 60 * 60 * 1000;

const getLadderStartMs = (league) => {
  const eventDate = league.eventDateTime || league.ladderDateTime || league.tournamentStartDate;
  if (!eventDate) return null;
  const eventTime = new Date(eventDate).getTime();
  return Number.isNaN(eventTime) ? null : eventTime;
};

const getEventStartMs = getLadderStartMs;

const countPlayableMatches = (league) => (
  (league.matches || []).filter((match) => !match.isRestRound).length
);

const getScheduledDurationMs = (league) => {
  const perMatchMin = Number(league.durationMinutes);
  if (!Number.isFinite(perMatchMin) || perMatchMin <= 0) return null;

  const matchCount = countPlayableMatches(league);
  const slots = Math.max(1, matchCount || 1);
  return slots * perMatchMin * 60 * 1000;
};

const applyScheduledLadderEnd = (league) => {
  const startMs = getLadderStartMs(league);
  const durationMs = getScheduledDurationMs(league);
  if (startMs == null || durationMs == null) return null;

  const end = new Date(startMs + durationMs);
  league.tournamentEndDate = end;
  return end;
};

const applyScheduledEventEnd = applyScheduledLadderEnd;

const getLadderEndMs = (league) => {
  const startMs = getLadderStartMs(league);
  if (startMs == null) return null;

  if (league.tournamentEndDate) {
    const endMs = new Date(league.tournamentEndDate).getTime();
    if (!Number.isNaN(endMs) && endMs > startMs) return endMs;
  }

  const scheduledMs = getScheduledDurationMs(league);
  if (scheduledMs != null) return startMs + scheduledMs;

  const durationMin = Number(league.durationMinutes);
  if (Number.isFinite(durationMin) && durationMin > 0) {
    return startMs + durationMin * 60 * 1000;
  }

  return startMs + DEFAULT_DURATION_MS;
};

const getEventEndMs = getLadderEndMs;

const hasLadderStarted = (league) => {
  const eventTime = getLadderStartMs(league);
  if (eventTime == null) return false;
  return Date.now() >= eventTime;
};

const hasEventStarted = hasLadderStarted;

const isLadderCompleted = (league) => {
  if (String(league.status || "").toLowerCase() === "completed") return true;
  const endMs = getLadderEndMs(league);
  if (endMs == null) return false;
  return Date.now() >= endMs;
};

const isEventCompleted = isLadderCompleted;

const isScoringClosed = (league) => isLadderCompleted(league);
const isScoringOpen = (league) => hasLadderStarted(league) && !isScoringClosed(league);

const formatStartsInLabel = (league) => {
  const startMs = getLadderStartMs(league);
  if (startMs == null) return null;
  const diffMs = startMs - Date.now();
  if (diffMs <= 0) return null;
  const totalMin = Math.max(1, Math.ceil(diffMs / 60000));
  if (totalMin >= 60) {
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return mins ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${totalMin} min`;
};

const goLiveNow = (league) => {
  const now = new Date();

  league.eventDateTime = now;
  league.ladderDateTime = now;
  league.tournamentStartDate = now;
  applyScheduledLadderEnd(league);
  if (!league.tournamentEndDate) {
    const durationMin = Number(league.durationMinutes);
    const durationMs = (
      Number.isFinite(durationMin) && durationMin > 0 ? durationMin : 60
    ) * 60 * 1000;
    league.tournamentEndDate = new Date(now.getTime() + durationMs);
  }

  const status = String(league.status || "").toLowerCase();
  if (!status || status === "open" || status === "forming" || status === "ready") {
    league.status = "in_progress";
  }
  if (league.groupsGenerated) {
    league.registrationStatus = "closed";
  }
  return {
    start: league.eventDateTime,
    end: league.tournamentEndDate,
  };
};

const isCheckInOpen = (league) => {
  const options = getLadderOptions(league);
  if (!options.autoOpenCheckIn) return false;

  const eventTime = getLadderStartMs(league);
  if (eventTime == null) return false;
  if (Date.now() >= eventTime) return false;
  return Date.now() >= eventTime - CHECK_IN_WINDOW_MS;
};

const getCheckInOpensAtMs = (league) => {
  if (!getLadderOptions(league).autoOpenCheckIn) return null;
  const eventTime = getLadderStartMs(league);
  if (eventTime == null) return null;
  return eventTime - CHECK_IN_WINDOW_MS;
};

const getCheckInOpensInSeconds = (league) => {
  const opensAt = getCheckInOpensAtMs(league);
  if (opensAt == null) return null;
  const diffMs = opensAt - Date.now();
  if (diffMs <= 0) return null;
  return Math.ceil(diffMs / 1000);
};

const getCheckInOpensInMinutes = (league) => {
  const seconds = getCheckInOpensInSeconds(league);
  if (seconds == null) return null;
  return Math.ceil(seconds / 60);
};

const isSignupLocked = (league) => {
  const eventTime = getLadderStartMs(league);
  if (eventTime == null) return false;
  if (Date.now() >= eventTime) return true;

  if (!getLadderOptions(league).autoOpenCheckIn) return false;
  return Date.now() >= eventTime - CHECK_IN_WINDOW_MS;
};

const isSignupWithdrawLocked = isSignupLocked;
const isWithdrawLocked = (league) => hasLadderStarted(league);

const isOutsideRegistrationWindow = (league) => {
  const now = Date.now();
  if (league.registrationStartDate) {
    const opens = new Date(league.registrationStartDate).getTime();
    if (!Number.isNaN(opens) && now < opens) return "not_open";
  }
  if (league.registrationEndDate) {
    const closes = new Date(league.registrationEndDate).getTime();
    if (!Number.isNaN(closes) && now >= closes) return "closed";
  }
  return null;
};

const canManagePartnersForLadder = (league) => (
  (league.registrationStatus || "open") === "open"
  && !league.groupsGenerated
  && !hasLadderStarted(league)
);

const canManagePartnersForEvent = canManagePartnersForLadder;

module.exports = {
  formatLadderDateTime,
  formatEventDateTime,
  buildDisplayTitle,
  getLadderStartMs,
  getEventStartMs,
  getLadderEndMs,
  getEventEndMs,
  countPlayableMatches,
  getScheduledDurationMs,
  applyScheduledLadderEnd,
  applyScheduledEventEnd,
  hasLadderStarted,
  hasEventStarted,
  isLadderCompleted,
  isEventCompleted,
  isScoringClosed,
  isScoringOpen,
  formatStartsInLabel,
  goLiveNow,
  isCheckInOpen,
  getCheckInOpensInMinutes,
  getCheckInOpensInSeconds,
  getCheckInOpensAtMs,
  isSignupLocked,
  isSignupWithdrawLocked,
  isWithdrawLocked,
  isOutsideRegistrationWindow,
  canManagePartnersForLadder,
  canManagePartnersForEvent,
  CHECK_IN_WINDOW_MS,
};
