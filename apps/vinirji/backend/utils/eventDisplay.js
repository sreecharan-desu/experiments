const formatEventDateTime = (value) => {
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

const buildDisplayTitle = (league) => {
  const name = String(league.leagueName || "Event").trim();
  const location = String(league.location || "").trim();
  const when = formatEventDateTime(league.eventDateTime || league.tournamentStartDate);
  const parts = [name];
  if (location) parts.push(location);
  if (when) parts.push(when);
  return parts.join(" · ");
};

const CHECK_IN_WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_DURATION_MS = 60 * 60 * 1000;

const getEventStartMs = (league) => {
  const eventDate = league.eventDateTime || league.tournamentStartDate;
  if (!eventDate) return null;
  const eventTime = new Date(eventDate).getTime();
  return Number.isNaN(eventTime) ? null : eventTime;
};

const countPlayableMatches = (league) => (
  (league.matches || []).filter((match) => !match.isRestRound).length
);

/**
 * durationMinutes is per match. Event length = playable matches × that limit.
 * Falls back to one slot of duration when the schedule is not generated yet.
 */
const getScheduledDurationMs = (league) => {
  const perMatchMin = Number(league.durationMinutes);
  if (!Number.isFinite(perMatchMin) || perMatchMin <= 0) return null;

  const matchCount = countPlayableMatches(league);
  const slots = Math.max(1, matchCount || 1);
  return slots * perMatchMin * 60 * 1000;
};

/** Write tournamentEndDate from start + matches × per-match duration. */
const applyScheduledEventEnd = (league) => {
  const startMs = getEventStartMs(league);
  const durationMs = getScheduledDurationMs(league);
  if (startMs == null || durationMs == null) return null;

  const end = new Date(startMs + durationMs);
  league.tournamentEndDate = end;
  return end;
};

/** Absolute end of the live session (for Upcoming → Past). */
const getEventEndMs = (league) => {
  const startMs = getEventStartMs(league);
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

/** True once wall-clock reaches event start (locks withdraw / partners / check-in). */
const hasEventStarted = (league) => {
  const eventTime = getEventStartMs(league);
  if (eventTime == null) return false;
  return Date.now() >= eventTime;
};

/**
 * True when the live session is over (leaves Upcoming).
 * Explicit status "completed" also counts.
 */
const isEventCompleted = (league) => {
  if (String(league.status || "").toLowerCase() === "completed") return true;
  const endMs = getEventEndMs(league);
  if (endMs == null) return false;
  return Date.now() >= endMs;
};

/** Scores freeze once the session has ended. */
const isScoringClosed = (league) => isEventCompleted(league);

/** Scoring is allowed only after wall-clock start and before session end. */
const isScoringOpen = (league) => hasEventStarted(league) && !isScoringClosed(league);

const formatStartsInLabel = (league) => {
  const startMs = getEventStartMs(league);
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

/**
 * Admin "treat as live": start = now, end = now + (matches × per-match duration).
 * Keeps registration closed when groups already exist.
 */
const goLiveNow = (league) => {
  const now = new Date();

  league.eventDateTime = now;
  league.tournamentStartDate = now;
  applyScheduledEventEnd(league);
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
  const { getEventOptions } = require("./eventOptions");
  const options = getEventOptions(league);
  if (!options.autoOpenCheckIn) return false;

  const eventTime = getEventStartMs(league);
  if (eventTime == null) return false;
  // Check-in only during the pre-start window
  if (Date.now() >= eventTime) return false;
  return Date.now() >= eventTime - CHECK_IN_WINDOW_MS;
};

const getCheckInOpensAtMs = (league) => {
  const { getEventOptions } = require("./eventOptions");
  if (!getEventOptions(league).autoOpenCheckIn) return null;

  const eventTime = getEventStartMs(league);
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

/** New sign-ups lock once check-in opens (when auto check-in is enabled), and after start. */
const isSignupLocked = (league) => {
  const eventTime = getEventStartMs(league);
  if (eventTime == null) return false;
  if (Date.now() >= eventTime) return true;

  const { getEventOptions } = require("./eventOptions");
  if (!getEventOptions(league).autoOpenCheckIn) return false;
  return Date.now() >= eventTime - CHECK_IN_WINDOW_MS;
};

/** @deprecated Alias — prefer isSignupLocked (withdraw is separate, UBR-style). */
const isSignupWithdrawLocked = isSignupLocked;

/**
 * Withdraw stays open during check-in (UBR-style).
 * Locked only after the event has started.
 */
const isWithdrawLocked = (league) => hasEventStarted(league);

const isOutsideRegistrationWindow = (league) => {
  const now = Date.now();
  if (league.registrationStartDate) {
    const opens = new Date(league.registrationStartDate).getTime();
    if (!Number.isNaN(opens) && now < opens) return "not_open";
  }
  if (league.registrationEndDate) {
    const closes = new Date(league.registrationEndDate).getTime();
    // Closed at the exact registration end datetime (inclusive)
    if (!Number.isNaN(closes) && now >= closes) return "closed";
  }
  return null;
};

/** Partner changes allowed until groups generate or the event starts (UBR: still ok during check-in). */
const canManagePartnersForEvent = (league) => (
  (league.registrationStatus || "open") === "open"
  && !league.groupsGenerated
  && !hasEventStarted(league)
);

module.exports = {
  formatEventDateTime,
  buildDisplayTitle,
  getEventStartMs,
  getEventEndMs,
  countPlayableMatches,
  getScheduledDurationMs,
  applyScheduledEventEnd,
  hasEventStarted,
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
  canManagePartnersForEvent,
  CHECK_IN_WINDOW_MS,
};
