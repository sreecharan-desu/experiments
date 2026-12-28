import confetti, { type Options } from "canvas-confetti";

export type ConfettiIntensity = "full" | "pop" | "nudge";

const INTENSITY: Record<ConfettiIntensity, { durationMs: number; particleCount: number }> = {
  full: { durationMs: 2800, particleCount: 22 },
  pop: { durationMs: 2000, particleCount: 14 },
  nudge: { durationMs: 1200, particleCount: 8 },
};

type Shooter = (options?: Options) => void;

const shooterCache = new WeakMap<HTMLElement, Shooter>();

function isSmallScreen() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 639px)").matches;
}

/** Tune burst density — small screens get fewer particles and fewer salvos. */
function burstPlan(intensity: ConfettiIntensity) {
  const base = INTENSITY[intensity];
  if (isSmallScreen()) {
    return {
      durationMs: Math.min(base.durationMs, 1600),
      particleCount: Math.max(6, Math.round(base.particleCount * 0.35)),
      intervalMs: 450,
      maxBursts: 3,
    };
  }
  return {
    durationMs: base.durationMs,
    particleCount: base.particleCount,
    intervalMs: 300,
    maxBursts: null as number | null,
  };
}

/** Match gradelite: left and right cannons. */
export function fireSideCannons(shoot: Shooter, particleCount: number) {
  shoot({ particleCount, angle: 60, spread: 88, origin: { x: 0 } });
  shoot({ particleCount, angle: 120, spread: 88, origin: { x: 1 } });
}

function shooterForRoot(root: HTMLElement): Shooter {
  if (root === document.body) {
    return (options) => {
      void confetti(options);
    };
  }
  const cached = shooterCache.get(root);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.className = "abc-confetti-canvas";
  canvas.setAttribute("aria-hidden", "true");
  if (getComputedStyle(root).position === "static") {
    root.style.position = "relative";
  }
  root.appendChild(canvas);

  const shoot = confetti.create(canvas, {
    resize: true,
    useWorker: false,
  });
  const wrapped: Shooter = (options) => {
    void shoot(options);
  };
  shooterCache.set(root, wrapped);
  return wrapped;
}

/** Gradelite-style dual-cannon burst for `durationMs`. Returns a cancel function. */
export function runConfettiBurst(
  root: HTMLElement,
  intensity: ConfettiIntensity = "full",
): () => void {
  const shoot = shooterForRoot(root);
  const plan = burstPlan(intensity);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduced) {
    fireSideCannons(shoot, Math.max(6, plan.particleCount));
    return () => {};
  }

  let cancelled = false;
  let bursts = 0;
  const end = Date.now() + plan.durationMs;

  const tick = () => {
    if (cancelled) return;
    if (plan.maxBursts !== null && bursts >= plan.maxBursts) return;
    bursts += 1;
    fireSideCannons(shoot, plan.particleCount);
    if (Date.now() < end && (plan.maxBursts === null || bursts < plan.maxBursts)) {
      window.setTimeout(tick, plan.intervalMs);
    }
  };
  tick();

  return () => {
    cancelled = true;
  };
}
