"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";

type AveryProps = {
  className?: string;
  size?: "hero" | "card" | "inline";
  variant?: "ink" | "outline" | "paper";
};

export function Avery({ className, size = "hero", variant = "ink" }: AveryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLDivElement>(null);
  const leftEyeRef = useRef<HTMLSpanElement>(null);
  const rightEyeRef = useRef<HTMLSpanElement>(null);
  const gazeRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);

  const max = size === "hero" ? 22 : size === "card" ? 14 : 7;
  const openEye = size === "hero" ? 56 : size === "card" ? 44 : 16;

  useLayoutEffect(() => {
    const left = leftEyeRef.current;
    const right = rightEyeRef.current;
    if (!left || !right) return;
    left.style.height = `${openEye}px`;
    right.style.height = `${openEye}px`;
  }, [openEye]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tick = () => {
      const t = targetRef.current;
      const g = gazeRef.current;
      g.x += (t.x - g.x) * (reduced ? 1 : 0.16);
      g.y += (t.y - g.y) * (reduced ? 1 : 0.16);
      const eyes = eyesRef.current;
      if (eyes) {
        eyes.style.transform = `translate3d(calc(-50% + ${g.x * max}px), ${g.y * max * 0.8}px, 0)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    const onMove = (e: MouseEvent) => {
      const el = rootRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.36;
      targetRef.current = {
        x: Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width * 0.45))),
        y: Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height * 0.45))),
      };
      if (variant === "ink" && faceRef.current) {
        faceRef.current.style.boxShadow = "0 -24px 80px -40px rgba(24,95,165,0.35)";
      }
    };

    const onLeave = () => {
      targetRef.current = { x: 0, y: 0 };
      if (faceRef.current) faceRef.current.style.boxShadow = "";
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("blur", onLeave);
    document.documentElement.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("blur", onLeave);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, [max, variant]);

  // setInterval blink — does not depend on rAF (which can stall in background tabs)
  useEffect(() => {
    const left = leftEyeRef.current;
    const right = rightEyeRef.current;
    if (!left || !right) return;

    let cancelled = false;
    let phaseTimer = 0;
    let animTimer = 0;

    const setH = (h: number) => {
      left.style.setProperty("height", `${Math.max(3, h)}px`);
      right.style.setProperty("height", `${Math.max(3, h)}px`);
    };

    setH(openEye);

    const easeInOut = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const blinkOnce = () =>
      new Promise<void>((resolve) => {
        const duration = 500;
        const started = performance.now();
        const closed = 3;

        const step = () => {
          if (cancelled) {
            resolve();
            return;
          }
          const t = Math.min(1, (performance.now() - started) / duration);
          let h: number;
          if (t < 0.28) {
            h = openEye + (closed - openEye) * easeInOut(t / 0.28);
          } else if (t < 0.4) {
            h = closed;
          } else {
            h = closed + (openEye - closed) * easeInOut((t - 0.4) / 0.6);
          }
          setH(h);
          if (t < 1) {
            animTimer = window.setTimeout(step, 16);
          } else {
            setH(openEye);
            resolve();
          }
        };
        step();
      });

    const loop = async () => {
      // First blink almost immediately so it's obvious
      await new Promise<void>((r) => {
        phaseTimer = window.setTimeout(r, 400);
      });
      while (!cancelled) {
        await blinkOnce();
        if (cancelled) return;
        if (Math.random() < 0.28) {
          await new Promise<void>((r) => {
            phaseTimer = window.setTimeout(r, 140);
          });
          if (cancelled) return;
          await blinkOnce();
        }
        await new Promise<void>((r) => {
          phaseTimer = window.setTimeout(r, 1800 + Math.random() * 2200);
        });
      }
    };

    void loop();

    return () => {
      cancelled = true;
      window.clearTimeout(phaseTimer);
      window.clearTimeout(animTimer);
      setH(openEye);
    };
  }, [openEye]);

  const dims =
    size === "hero"
      ? "h-[min(52vw,420px)] w-[min(92vw,720px)]"
      : size === "card"
        ? "h-[220px] w-[220px]"
        : "h-16 w-16";

  const face =
    variant === "outline"
      ? "border-[1.5px] border-white/55 bg-transparent"
      : variant === "paper"
        ? "border border-primary/10 bg-[#F1EFE8]"
        : "bg-[#042C53]";

  const eyeFill =
    variant === "outline"
      ? "border border-white/70 bg-transparent"
      : variant === "paper"
        ? "bg-[#042C53]"
        : "bg-[#F1EFE8]";

  const nameColor =
    variant === "paper" ? "text-[#042C53]" : variant === "outline" ? "text-white" : "text-[#F1EFE8]";

  const nameSize =
    size === "hero"
      ? "text-[clamp(1.1rem,2.4vw,1.75rem)]"
      : size === "card"
        ? "text-base"
        : "text-[8px]";

  const eyeW =
    size === "hero" ? "w-[8.5%] min-w-[20px] max-w-[44px]" : size === "card" ? "w-7" : "w-2.5";

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="Avery, EigenH AI agent"
      data-avery-blink="interval"
      className={cn("pointer-events-none relative select-none", dims, className)}
    >
      <div
        ref={faceRef}
        className={cn(
          "absolute inset-x-0 bottom-0 top-[8%] overflow-hidden rounded-t-full transition-[box-shadow] duration-500",
          face,
        )}
      >
        {variant === "ink" ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(133,183,235,0.18),transparent_55%)]"
          />
        ) : null}

        <div
          ref={eyesRef}
          className={cn(
            "absolute left-1/2 top-[32%] flex origin-center items-center justify-center gap-[18%]",
            size === "hero" ? "w-[44%]" : size === "card" ? "w-[48%]" : "w-[50%]",
          )}
          style={{ transform: "translate3d(-50%, 0, 0)" }}
        >
          <span ref={leftEyeRef} className={cn("block shrink-0 rounded-full", eyeFill, eyeW)} />
          <span ref={rightEyeRef} className={cn("block shrink-0 rounded-full", eyeFill, eyeW)} />
        </div>

        <p
          className={cn(
            "absolute left-1/2 top-[58%] -translate-x-1/2 font-display font-bold uppercase tracking-[0.28em]",
            nameColor,
            nameSize,
          )}
        >
          AVERY
        </p>
      </div>
    </div>
  );
}
