"use client";

import { useEffect, useRef, useState } from "react";
import { usePortalRoot } from "@/hooks/useFullscreen";
import { runConfettiBurst, type ConfettiIntensity } from "@/lib/confettiBurst";

/**
 * Win celebration — gradelite-style dual cannons via canvas-confetti.
 * Fires once each time `active` rises to true.
 */
export function Confetti({
  active,
  intensity = "full",
}: {
  active: boolean;
  intensity?: ConfettiIntensity;
}) {
  const portalRoot = usePortalRoot();
  const [mounted, setMounted] = useState(false);
  const wasActive = useRef(false);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !portalRoot) return;

    const rising = active && !wasActive.current;
    wasActive.current = active;
    if (!rising) return;

    cancelRef.current?.();
    cancelRef.current = runConfettiBurst(portalRoot, intensity);

    return () => {
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, [mounted, portalRoot, active, intensity]);

  useEffect(
    () => () => {
      cancelRef.current?.();
    },
    [],
  );

  return null;
}
