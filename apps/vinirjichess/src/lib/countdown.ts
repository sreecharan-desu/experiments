/** Break a millisecond remainder into the four units the event clock shows. */

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function countdownParts(ms: number): CountdownParts {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
  };
}

export function formatCountdownCompact(ms: number) {
  if (ms <= 0) return "now";
  const { days, hours, minutes, seconds } = countdownParts(ms);
  const bits: string[] = [];
  if (days) bits.push(`${days}d`);
  if (days || hours) bits.push(`${hours}h`);
  bits.push(`${minutes}m`);
  bits.push(`${seconds}s`);
  return bits.join(" ");
}

export const TIME_CONTROLS = [
  { label: "3 min (Blitz)", initial: 180_000, increment: 0 },
  { label: "5 min (Blitz)", initial: 300_000, increment: 0 },
  { label: "10 min (Rapid)", initial: 600_000, increment: 0 },
  { label: "15 | 10 (Rapid)", initial: 900_000, increment: 10_000 },
  { label: "30 min (Classical)", initial: 1_800_000, increment: 0 },
] as const;

export function timeControlIndexOf(tc: { initial: number; increment: number }) {
  const i = TIME_CONTROLS.findIndex((x) => x.initial === tc.initial && x.increment === tc.increment);
  return i >= 0 ? String(i) : "";
}

/** `datetime-local` wants a wall-clock string with no timezone suffix. */
export function toDatetimeLocalValue(value: string | Date) {
  const d = typeof value === "string" ? new Date(value) : value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function defaultStartLocal() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  return toDatetimeLocalValue(d);
}

const PAST_SLACK_MS = 60_000;

/** True when the start is already behind the clock (1 minute of slack). */
export function isPastStart(startsAt: string | Date, now = Date.now()) {
  const t = new Date(startsAt).getTime();
  return Number.isNaN(t) || t < now - PAST_SLACK_MS;
}
