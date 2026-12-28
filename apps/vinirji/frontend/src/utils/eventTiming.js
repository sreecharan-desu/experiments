/** Check-in opens this many ms before event start (matches backend). */
export const CHECK_IN_WINDOW_MS = 10 * 60 * 1000;

/** Parse an absolute instant (ISO string or Date). Always compare via UTC ms. */
export function toInstantMs(value) {
  if (value == null || value === "") return null;
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function getEventStartMs(event) {
  return toInstantMs(event?.eventDate || event?.eventDateTime || event?.tournamentStartDate);
}

/**
 * When check-in opens, as absolute UTC ms.
 * Prefers server-provided checkInOpensAt; else derives from start − 10m when auto check-in is on.
 */
export function getCheckInOpensAtMs(event) {
  const fromServer = toInstantMs(event?.checkInOpensAt);
  if (fromServer != null) return fromServer;

  if (event?.options?.autoOpenCheckIn === false) return null;

  const startMs = getEventStartMs(event);
  if (startMs == null) return null;
  return startMs - CHECK_IN_WINDOW_MS;
}

/**
 * Live check-in / signup lock state from absolute timestamps (timezone-safe).
 * Does not trust stale canCheckIn flags from a prior API fetch.
 */
export function resolveEventTiming(event, nowMs = Date.now()) {
  const startMs = getEventStartMs(event);
  const opensAtMs = getCheckInOpensAtMs(event);
  const autoOpen = event?.options?.autoOpenCheckIn !== false;
  const isPast = startMs != null && nowMs >= startMs;

  const durationMin = Number(event?.durationMinutes);
  let endMs = null;
  if (event?.tournamentEndDate) {
    const fromEnd = toInstantMs(event.tournamentEndDate);
    if (fromEnd != null && startMs != null && fromEnd > startMs) endMs = fromEnd;
  }
  if (endMs == null && startMs != null) {
    const matchCount = Number(event?.matchCount)
      || Number(event?.structureMeta?.matchCount)
      || (Array.isArray(event?.matches) ? event.matches.filter((m) => !m.isRestRound).length : 0);
    const slots = Math.max(1, matchCount || 1);
    const perMatch = Number.isFinite(durationMin) && durationMin > 0 ? durationMin : 60;
    endMs = startMs + slots * perMatch * 60 * 1000;
  }
  const isFinished = Boolean(event?.isCompleted)
    || (event?.status === "completed")
    || (endMs != null && nowMs >= endMs);

  const canCheckIn = Boolean(
    autoOpen
    && !event?.isCheckedIn
    && startMs != null
    && opensAtMs != null
    && nowMs >= opensAtMs
    && nowMs < startMs,
  );

  const signupLocked = Boolean(
    isPast || (autoOpen && opensAtMs != null && nowMs >= opensAtMs),
  );

  const remainingToOpenSeconds = opensAtMs != null && nowMs < opensAtMs
    ? Math.max(0, Math.floor((opensAtMs - nowMs) / 1000))
    : null;

  return {
    startMs,
    endMs,
    opensAtMs,
    isPast,
    isFinished,
    canCheckIn,
    signupLocked,
    remainingToOpenSeconds,
    checkInOpensAtIso: opensAtMs != null ? new Date(opensAtMs).toISOString() : null,
  };
}

/** Calendar window + admin close — keep list and detail copy in sync. */
export function resolveRegistrationCopy(event, COPY, formatWhen, timing = null) {
  const adminClosed = (event?.registrationStatus || "open") !== "open";
  const windowState = event?.registrationWindow
    || (event?.registrationStartDate && new Date(event.registrationStartDate).getTime() > Date.now()
      ? "not_open"
      : event?.registrationEndDate && Date.now() >= new Date(event.registrationEndDate).getTime()
        ? "closed"
        : "open");

  if (timing?.isFinished || event?.isCompleted) return COPY.pastEventLocked;
  if (timing?.isPast) return COPY.eventInProgress;
  if (adminClosed) return COPY.registrationClosed;
  if (windowState === "not_open") {
    return COPY.registrationNotOpenYet(formatWhen?.(event?.registrationStartDate) || null);
  }
  if (windowState === "closed") return COPY.registrationWindowEnded;
  if (timing?.signupLocked || event?.signupWithdrawLocked || event?.signupLocked) {
    return COPY.registrationLockedByCheckIn;
  }
  return COPY.registrationOpen;
}
