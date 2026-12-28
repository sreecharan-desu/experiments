"use client";

import { useEffect, type FocusEvent, type RefObject } from "react";

export function closeDetails(el: HTMLDetailsElement | null) {
  el?.removeAttribute("open");
}

export function dismissDetailsOnFocusLeave(event: FocusEvent<HTMLDetailsElement>) {
  const next = event.relatedTarget;
  if (next instanceof Node && event.currentTarget.contains(next)) return;
  closeDetails(event.currentTarget);
}

export function useDismissDetails(ref: RefObject<HTMLDetailsElement | null>, pathname: string) {
  useEffect(() => {
    closeDetails(ref.current);
  }, [pathname, ref]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const el = ref.current;
      if (!el?.open) return;
      if (event.target instanceof Node && el.contains(event.target)) return;
      closeDetails(el);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeDetails(ref.current);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [ref]);
}
