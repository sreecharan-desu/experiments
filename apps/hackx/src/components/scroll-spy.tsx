"use client";

import { useEffect } from "react";

const SECTIONS = [
  { id: "courses" },
  { id: "about" },
  { id: "method" },
  { id: "instructor" },
  { id: "faq" },
];

export function ScrollSpy() {
  useEffect(() => {
    let timeout: NodeJS.Timeout;

    const handleScroll = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (window.location.pathname !== "/") return;

        const scrollPos = window.scrollY + 200;
        let activeSectionId = "";

        if (window.scrollY > 250) {
          for (const section of SECTIONS) {
            const el = document.getElementById(section.id);
            if (el) {
              const top = el.offsetTop;
              const height = el.offsetHeight;
              if (scrollPos >= top && scrollPos < top + height) {
                activeSectionId = section.id;
                break;
              }
            }
          }
        }

        const targetHash = activeSectionId ? `#${activeSectionId}` : "";
        if (window.location.hash !== targetHash) {
          const newUrl = targetHash ? `/${targetHash}` : "/";
          window.history.replaceState(null, "", newUrl);
        }
      }, 50);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return null;
}

