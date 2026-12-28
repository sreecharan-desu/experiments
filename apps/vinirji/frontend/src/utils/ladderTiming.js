/** Check-in opens this many ms before ladder start (matches backend). */
export const CHECK_IN_WINDOW_MS = 10 * 60 * 1000;

/** Parse an absolute instant (ISO string or Date). Always compare via UTC ms. */
export function toInstantMs(value) {
  if (value == null || value === "") return null;
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function getLadderStartMs(ladder) {
  return toInstantMs(ladder?.ladderDate || ladder?.eventDate || ladder?.ladderDateTime || ladder?.eventDateTime || ladder?.tournamentStartDate);
}

export const getEventStartMs = getLadderStartMs;

/**
 * When check-in opens, as absolute UTC ms.
 */
export function getCheckInOpensAtMs(ladder) {
  const fromServer = toInstantMs(ladder?.checkInOpensAt);
  if (fromServer != null) return fromServer;

  if (ladder?.options?.autoOpenCheckIn === false) return null;

  const startMs = getLadderStartMs(ladder);
  if (startMs == null) return null;
  return startMs - CHECK_IN_WINDOW_MS;
}

export function resolveLadderTiming(ladder, nowMs = Date.now()) {
  const startMs = getLadderStartMs(ladder);
  const opensAtMs = getCheckInOpensAtMs(ladder);
  const autoOpen = ladder?.options?.autoOpenCheckIn !== false;
  const isPast = startMs != null && nowMs >= startMs;

  const durationMin = Number(ladder?.durationMinutes);
  let endMs = null;
  if (ladder?.tournamentEndDate) {
    const fromEnd = toInstantMs(ladder.tournamentEndDate);
    if (fromEnd != null && startMs != null && fromEnd > startMs) endMs = fromEnd;
  }
  if (endMs == null && startMs != null) {
    const matchCount = Number(ladder?.matchCount)
      || Number(ladder?.structureMeta?.matchCount)
      || (Array.isArray(ladder?.matches) ? ladder.matches.filter((m) => !m.isRestRound).length : 0);
    const slots = Math.max(1, matchCount || 1);
    const perMatch = Number.isFinite(durationMin) && durationMin > 0 ? durationMin : 60;
    endMs = startMs + slots * perMatch * 60 * 1000;
  }
  const isFinished = Boolean(ladder?.isCompleted)
    || (ladder?.status === "completed")
    || (endMs != null && nowMs >= endMs);

  const canCheckIn = Boolean(
    autoOpen
    && !ladder?.isCheckedIn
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

export const resolveEventTiming = resolveLadderTiming;

export function resolveRegistrationCopy(ladder, COPY, formatWhen, timing = null) {
  const adminClosed = (ladder?.registrationStatus || "open") !== "open";
  const windowState = ladder?.registrationWindow
    || (ladder?.registrationStartDate && new Date(ladder.registrationStartDate).getTime() > Date.now()
      ? "not_open"
      : ladder?.registrationEndDate && Date.now() >= new Date(ladder.registrationEndDate).getTime()
        ? "closed"
        : "open");

  if (timing?.isFinished || ladder?.isCompleted) return COPY.pastLadderLocked || COPY.pastEventLocked;
  if (timing?.isPast) return COPY.ladderInProgress || COPY.eventInProgress;
  if (adminClosed) return COPY.registrationClosed;
  if (windowState === "not_open") {
    return COPY.registrationNotOpenYet(formatWhen?.(ladder?.registrationStartDate) || null);
  }
  if (windowState === "closed") return COPY.registrationWindowEnded;
  if (timing?.signupLocked || ladder?.signupWithdrawLocked || ladder?.signupLocked) {
    return COPY.registrationLockedByCheckIn;
  }
  return COPY.registrationOpen;
}
