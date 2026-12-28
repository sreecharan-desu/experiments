import confetti from "canvas-confetti";

/** Subtle one-shot celebration — not garish. */
export function fireUnlockConfetti() {
  const base = {
    disableForReducedMotion: true,
    zIndex: 9999,
    ticks: 120,
    gravity: 1.1,
    scalar: 0.75,
    colors: ["#18181b", "#52525b", "#10b981", "#d4d4d8"],
  };

  void confetti({
    ...base,
    particleCount: 28,
    spread: 42,
    startVelocity: 22,
    origin: { x: 0.5, y: 0.72 },
  });

  window.setTimeout(() => {
    void confetti({
      ...base,
      particleCount: 16,
      spread: 56,
      startVelocity: 16,
      origin: { x: 0.42, y: 0.68 },
    });
  }, 120);
}
