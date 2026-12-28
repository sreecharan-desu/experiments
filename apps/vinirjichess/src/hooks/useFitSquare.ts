"use client";

import { useEffect, useRef, useState } from "react";

/** Visible bottom of the window — visualViewport on Edge/Chrome/Safari, not 100dvh. */
function visibleBottom() {
  const vv = window.visualViewport;
  if (vv && vv.height) return vv.offsetTop + vv.height;
  return document.documentElement.clientHeight || window.innerHeight;
}

/** Visible bottom, clipped by the mobile tab bar when it is on screen. */
function contentBottom() {
  const bottom = visibleBottom();
  const tab = document.querySelector("nav[aria-label='Primary']");
  if (!(tab instanceof HTMLElement)) return bottom;
  const top = tab.getBoundingClientRect().top;
  if (top <= 0 || top >= bottom) return bottom;
  return top;
}

function bindViewport(onChange: () => void) {
  onChange();
  window.addEventListener("resize", onChange);
  window.addEventListener("orientationchange", onChange);
  document.addEventListener("fullscreenchange", onChange);
  document.addEventListener("webkitfullscreenchange", onChange);
  return () => {
    window.removeEventListener("resize", onChange);
    window.removeEventListener("orientationchange", onChange);
    document.removeEventListener("fullscreenchange", onChange);
    document.removeEventListener("webkitfullscreenchange", onChange);
  };
}

/** Largest square that fits under the nav, beside an optional sidebar. */
export function useViewportBoardSize(inGame: boolean, fullscreen = false) {
  const [size, setSize] = useState(0);

  useEffect(() => {
    return bindViewport(() => {
      const nav = document.querySelector("nav[aria-label='Main']");
      const navBottom = fullscreen
        ? 0
        : nav instanceof HTMLElement
          ? Math.ceil(nav.getBoundingClientRect().bottom)
          : 0;
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      const sidebar = desktop ? 400 : 0;
      const padX = desktop ? 40 : 16;
      const chromeY = inGame
        ? desktop
          ? fullscreen
            ? 112
            : 140
          : 168
        : desktop
          ? fullscreen
            ? 100
            : 116
          : 108;
      const vv = window.visualViewport;
      const visRight = vv ? vv.offsetLeft + vv.width : window.innerWidth;
      const byHeight = contentBottom() - navBottom - chromeY;
      const byWidth = visRight - sidebar - padX;
      const next = Math.floor(Math.min(byHeight, byWidth));
      setSize(Math.max(desktop ? 280 : 220, Math.min(next, desktop ? 1100 : 720)));
    });
  }, [inGame, fullscreen]);

  return size;
}

/** Height left under the site nav, using the pixels the user can actually see. */
export function useVisibleMainHeight() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    return bindViewport(() => {
      const nav = document.querySelector("nav[aria-label='Main']");
      const navBottom = nav instanceof HTMLElement ? nav.getBoundingClientRect().bottom : 0;
      setHeight(Math.max(0, Math.floor(contentBottom() - navBottom)));
    });
  }, []);

  return height;
}

/**
 * Largest square that fits a slot and stays on screen.
 * Caps against visualViewport so Windows laptop + Edge cannot clip the board.
 */
export function useFitSquare(inset = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const { width, height, top, left } = el.getBoundingClientRect();
      const vv = window.visualViewport;
      const visRight = vv ? vv.offsetLeft + vv.width : window.innerWidth;
      const maxH = contentBottom() - top - 8;
      const maxW = visRight - left - 8 - inset;
      const usableH = height > 16 ? Math.min(height, maxH) : maxH;
      const next = Math.floor(
        Math.min(
          Math.max(0, width - inset),
          Math.max(0, usableH),
          Math.max(0, maxH),
          Math.max(0, maxW),
        ),
      );
      setSize(next);
    };

    const stopViewport = bindViewport(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const raf = window.requestAnimationFrame(measure);
    return () => {
      window.cancelAnimationFrame(raf);
      stopViewport();
      ro.disconnect();
    };
  }, [inset]);

  return { ref, size };
}
