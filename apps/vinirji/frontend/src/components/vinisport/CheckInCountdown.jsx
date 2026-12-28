import { useEffect, useState } from "react";
import { formatCountdownClock } from "../../utils/formatDuration";

/**
 * Live HH:MM:SS countdown to a target instant. Calls onOpen once when it reaches zero.
 */
export default function CheckInCountdown({
  opensAtMs,
  targetMs,
  label = "Check in opens in:",
  onOpen,
  compact = false,
}) {
  const deadlineMs = targetMs ?? opensAtMs;

  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    if (deadlineMs == null) return 0;
    return Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
  });

  useEffect(() => {
    if (deadlineMs == null) {
      setRemainingSeconds(0);
      return undefined;
    }

    let opened = false;
    const tick = () => {
      const next = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next <= 0 && !opened) {
        opened = true;
        onOpen?.();
      }
      return next;
    };

    tick();
    const id = window.setInterval(() => {
      if (tick() <= 0) window.clearInterval(id);
    }, 1000);

    return () => window.clearInterval(id);
  }, [deadlineMs, onOpen]);

  if (remainingSeconds <= 0) {
    return null;
  }

  return (
    <div className={`vs-countdown${compact ? " vs-countdown--compact" : ""}`} aria-live="polite">
      <span className="vs-countdown-label">{label}</span>
      <span className="vs-countdown-clock">{formatCountdownClock(remainingSeconds)}</span>
    </div>
  );
}
