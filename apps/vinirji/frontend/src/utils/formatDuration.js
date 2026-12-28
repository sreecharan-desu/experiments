/**
 * Format a duration from total seconds (human prose).
 * e.g. 85812 → "23 hours 50 minutes 12 seconds"
 */
export function formatDurationSeconds(totalSeconds) {
  const secs = Math.max(0, Math.ceil(Number(totalSeconds) || 0));

  if (secs < 60) {
    return secs === 1 ? "1 second" : `${secs} seconds`;
  }

  const days = Math.floor(secs / 86400);
  const hours = Math.floor((secs % 86400) / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  const seconds = secs % 60;
  const parts = [];

  if (days > 0) {
    parts.push(days === 1 ? "1 day" : `${days} days`);
  }
  if (hours > 0) {
    parts.push(hours === 1 ? "1 hour" : `${hours} hours`);
  }
  if (minutes > 0) {
    parts.push(minutes === 1 ? "1 minute" : `${minutes} minutes`);
  }
  if (seconds > 0 || parts.length === 0) {
    parts.push(seconds === 1 ? "1 second" : `${seconds} seconds`);
  }

  return parts.join(" ");
}

/**
 * Fixed-width countdown clock — avoids layout shift while ticking.
 * e.g. 560 → "00:09:20", 90061 → "1d 01:01:01"
 */
export function formatCountdownClock(totalSeconds) {
  const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const days = Math.floor(secs / 86400);
  const hours = Math.floor((secs % 86400) / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  const seconds = secs % 60;
  const pad = (n) => String(n).padStart(2, "0");
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days}d ${clock}` : clock;
}

/** @deprecated Prefer formatDurationSeconds / formatCountdownClock */
export function formatDurationMinutes(totalMinutes) {
  return formatDurationSeconds(Math.max(0, Math.ceil(Number(totalMinutes) || 0)) * 60);
}
