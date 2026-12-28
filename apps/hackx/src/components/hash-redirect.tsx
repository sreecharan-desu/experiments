"use client";

import { useEffect } from "react";

const HASH_ALIASES: Record<string, string> = {
  wtf: "about",
};

/** Smoothly scrolls to target section element when hash is present in URL */
export function HashRedirect() {
  useEffect(() => {
    function scrollToCurrentHash() {
      let rawHash = window.location.hash.replace(/^#/, "").split("#")[0];
      if (!rawHash) return;
      if (HASH_ALIASES[rawHash]) {
        rawHash = HASH_ALIASES[rawHash];
      }
      const el = document.getElementById(rawHash);
      if (el) {
        // Allow hydration/layout to settle
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    }

    scrollToCurrentHash();
    window.addEventListener("hashchange", scrollToCurrentHash);
    return () => {
      window.removeEventListener("hashchange", scrollToCurrentHash);
    };
  }, []);

  return null;
}

