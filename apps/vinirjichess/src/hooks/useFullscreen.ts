"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

type FsEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type FsDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
};

function currentFullscreen() {
  const doc = document as FsDoc;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

/** Portal overlays (promotion, confetti) into the fullscreen subtree when active. */
export function getPortalRoot(): HTMLElement {
  const el = currentFullscreen();
  return (el ?? document.body) as HTMLElement;
}

export function usePortalRoot() {
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const update = () => setRoot(getPortalRoot());
    update();
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("webkitfullscreenchange", update);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      document.removeEventListener("webkitfullscreenchange", update);
    };
  }, []);

  return root;
}

export const BOARD_STAGE_FS =
  "h-[calc(100svh-var(--nav-h))] max-h-[calc(100svh-var(--nav-h))] overflow-hidden [&:fullscreen]:h-full [&:fullscreen]:max-h-none [&:fullscreen]:min-h-full [&:fullscreen]:overflow-hidden [&:fullscreen]:bg-canvas";

export function useFullscreen(
  ref: RefObject<HTMLElement | null>,
  options?: { hotkey?: boolean },
) {
  const [active, setActive] = useState(false);
  const [supported, setSupported] = useState(true);
  const hotkey = options?.hotkey ?? true;

  useEffect(() => {
    const doc = document as FsDoc;
    const root = document.documentElement as FsEl;
    // Prefer the standard flag; fall back to API presence. Do not AND with
    // webkitFullscreenEnabled === false — that hides the control on browsers
    // that only expose the unprefixed Fullscreen API.
    setSupported(
      Boolean(
        document.fullscreenEnabled ||
          doc.webkitFullscreenEnabled ||
          root.requestFullscreen ||
          root.webkitRequestFullscreen,
      ),
    );
    const onChange = () => setActive(currentFullscreen() === ref.current);
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, [ref]);

  const toggle = useCallback(async () => {
    const el = ref.current as FsEl | null;
    const doc = document as FsDoc;
    if (!el) return;
    try {
      if (currentFullscreen()) {
        await (document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
      } else {
        await (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.());
      }
    } catch {
      /* user gesture required or API blocked */
    }
  }, [ref]);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "f" && event.key !== "F") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const node = event.target as HTMLElement | null;
      if (node?.closest("input, textarea, select, [contenteditable=true]")) return;
      event.preventDefault();
      void toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, toggle]);

  return { active, toggle, supported };
}
