/** Time windows and dispatch ids for web-push jobs. Pure — safe to unit test. */

export const MS = {
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
} as const;

export const PUSH_WINDOWS = {
  /** "Starts in 30 minutes" — wider than the 5-minute cron so a tick cannot miss it. */
  startSoonMs: 40 * 60_000,
  /**
   * "Starts in 5 minutes" — first tick after remaining drops under 7 minutes.
   * Upper bound is wider than the 5-minute cron; lower bound stays above the 1-minute ping.
   */
  startFiveMinMs: 90_000,
  startFiveMaxMs: 7 * MS.minute,
  /** "Starts in 1 minute" — last 90 seconds. Relies on the live-server 4s tick. */
  startOneMaxMs: 90_000,
  /** "Starts tomorrow" — first tick that lands in this band claims the 24h reminder. */
  startDayMinMs: 20 * MS.hour,
  startDayMaxMs: 26 * MS.hour,
  /** Second nudge if a paired board is still empty. */
  gameWaitMinMs: 2 * MS.minute,
  gameWaitMaxMs: 12 * MS.minute,
  /** Only used when the round interval itself is long enough to be worth a ping. */
  nextRoundSoonMs: 8 * MS.minute,
  nextRoundMinIntervalMs: 5 * MS.minute,
  reengageAfterMs: 7 * MS.day,
} as const;

export type NotifyKind = "tournaments" | "games" | "reengage";

export function remainingMs(iso: string, now: number) {
  return new Date(iso).getTime() - now;
}

export function isStartDayReminderDue(startsAt: string, now: number) {
  const left = remainingMs(startsAt, now);
  return left > PUSH_WINDOWS.startDayMinMs && left <= PUSH_WINDOWS.startDayMaxMs;
}

export function isStartSoonReminderDue(startsAt: string, now: number) {
  const left = remainingMs(startsAt, now);
  return left > PUSH_WINDOWS.startFiveMaxMs && left <= PUSH_WINDOWS.startSoonMs;
}

export function isStartFiveReminderDue(startsAt: string, now: number) {
  const left = remainingMs(startsAt, now);
  return left > PUSH_WINDOWS.startFiveMinMs && left <= PUSH_WINDOWS.startFiveMaxMs;
}

export function isStartOneReminderDue(startsAt: string, now: number) {
  const left = remainingMs(startsAt, now);
  return left > 0 && left <= PUSH_WINDOWS.startOneMaxMs;
}

export function isNextRoundSoonDue(nextRoundAt: string, intervalMs: number, now: number) {
  if (intervalMs < PUSH_WINDOWS.nextRoundMinIntervalMs) return false;
  const left = remainingMs(nextRoundAt, now);
  return left > 0 && left <= PUSH_WINDOWS.nextRoundSoonMs;
}

export function isGameWaitDue(pairedAt: string, now: number) {
  const elapsed = now - new Date(pairedAt).getTime();
  return elapsed >= PUSH_WINDOWS.gameWaitMinMs && elapsed <= PUSH_WINDOWS.gameWaitMaxMs;
}

export function isReengageDue(
  lastActiveAt: string | undefined,
  createdAt: string | undefined,
  now: number,
) {
  const stamp = lastActiveAt || createdAt;
  if (!stamp) return false;
  return now - new Date(stamp).getTime() >= PUSH_WINDOWS.reengageAfterMs;
}

/** ISO week key in UTC, e.g. `2026-W34`. Caps re-engage to once a week. */
export function isoWeekKey(now: number) {
  const date = new Date(now);
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / MS.day + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export const dispatchId = {
  startDay: (tournamentId: string) => `tourney:${tournamentId}:start-24h`,
  startSoon: (tournamentId: string) => `tourney:${tournamentId}:start-30m`,
  startFive: (tournamentId: string) => `tourney:${tournamentId}:start-5m`,
  startOne: (tournamentId: string) => `tourney:${tournamentId}:start-1m`,
  nextRound: (tournamentId: string, round: number) =>
    `tourney:${tournamentId}:round:${round}:soon`,
  boardReady: (gameId: string) => `game:${gameId}:ready`,
  gameWait: (gameId: string) => `game:${gameId}:wait`,
  reengage: (userId: string, now: number) => `reengage:${userId}:${isoWeekKey(now)}`,
  cancelled: (tournamentId: string) => `tourney:${tournamentId}:cancelled`,
  finished: (tournamentId: string) => `tourney:${tournamentId}:finished`,
};

export type NotifyPrefs = {
  tournaments: boolean;
  games: boolean;
  reengage: boolean;
};

export function notifyPrefsOf(notify?: Partial<NotifyPrefs> | null): NotifyPrefs {
  return {
    tournaments: notify?.tournaments !== false,
    games: notify?.games !== false,
    reengage: notify?.reengage !== false,
  };
}
