"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { loadMe, subscribeMe, clearMe, type Me } from "@/components/me";
import { ThemeToggle } from "@/components/theme-toggle";
import { GoogleColorMark } from "@/components/google-color-mark";
import { GitHubMark } from "@/components/github-mark";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { signInWithGoogle, signInWithGitHub, signOutNow } from "@/lib/auth-actions";

// Register GSAP Plugins safely on client-side
if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase);
}

interface KineticNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KineticNavigation({ isOpen, onClose }: KineticNavigationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [me, setMe] = useState<Me | null>(null);

  // Load user profile
  useEffect(() => {
    let cancelled = false;

    function pull(force = false) {
      loadMe(force)
        .then((data) => {
          if (!cancelled) setMe(data);
        })
        .catch(() => {
          if (!cancelled) setMe({ email: null, admin: false });
        });
    }

    pull();
    const unsubscribe = subscribeMe(() => pull());
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  // GSAP Initial Setup & Hover Effects
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Create custom easing
    try {
      if (!gsap.parseEase("main")) {
        CustomEase.create("main", "0.65, 0.01, 0.05, 0.99");
        gsap.defaults({ ease: "main", duration: 0.7 });
      }
    } catch (e) {
      console.warn("CustomEase failed to load, falling back to default.", e);
      gsap.defaults({ ease: "power2.out", duration: 0.7 });
    }

    interface CleanableHTMLElement extends HTMLElement {
      _cleanup?: () => void;
    }

    const ctx = gsap.context(() => {
      const menuItems = container.querySelectorAll(".menu-list-item[data-shape]");
      const shapesContainer = container.querySelector(".ambient-background-shapes");

      menuItems.forEach((element) => {
        const item = element as CleanableHTMLElement;
        const shapeIndex = item.getAttribute("data-shape");
        const shape = shapesContainer ? shapesContainer.querySelector(`.bg-shape-${shapeIndex}`) : null;

        if (!shape) return;

        const shapeEls = shape.querySelectorAll(".shape-element");

        const onEnter = () => {
          if (shapesContainer) {
            shapesContainer.querySelectorAll(".bg-shape").forEach((s) => s.classList.remove("active"));
          }
          shape.classList.add("active");

          gsap.fromTo(
            shapeEls,
            { scale: 0.5, opacity: 0, rotation: -10 },
            {
              scale: 1,
              opacity: 1,
              rotation: 0,
              duration: 0.6,
              stagger: 0.08,
              ease: "back.out(1.7)",
              overwrite: "auto",
            }
          );
        };

        const onLeave = () => {
          gsap.to(shapeEls, {
            scale: 0.8,
            opacity: 0,
            duration: 0.3,
            ease: "power2.in",
            onComplete: () => shape.classList.remove("active"),
            overwrite: "auto",
          });
        };

        item.addEventListener("mouseenter", onEnter);
        item.addEventListener("mouseleave", onLeave);

        item._cleanup = () => {
          item.removeEventListener("mouseenter", onEnter);
          item.removeEventListener("mouseleave", onLeave);
        };
      });
    }, container);

    return () => {
      ctx.revert();
      if (container) {
        const items = container.querySelectorAll(".menu-list-item[data-shape]");
        items.forEach((element) => {
          const item = element as CleanableHTMLElement;
          if (item._cleanup) item._cleanup();
        });
      }
    };
  }, []);

  // Menu Open/Close Animation Effect
  useEffect(() => {
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      const navWrap = containerRef.current!.querySelector(".nav-overlay-wrapper");
      const menu = containerRef.current!.querySelector(".menu-content");
      const overlay = containerRef.current!.querySelector(".overlay");
      const bgPanels = containerRef.current!.querySelectorAll(".backdrop-layer");
      const menuLinks = containerRef.current!.querySelectorAll(".nav-link");
      const fadeTargets = containerRef.current!.querySelectorAll("[data-menu-fade]");

      const tl = gsap.timeline();

      if (isOpen) {
        if (navWrap) navWrap.setAttribute("data-nav", "open");

        tl.set(navWrap, { display: "block" })
          .fromTo(menu, { xPercent: 120 }, { xPercent: 0, duration: 0.5 }, "<")
          .fromTo(overlay, { autoAlpha: 0 }, { autoAlpha: 1 }, "<")
          .fromTo(bgPanels, { xPercent: 101 }, { xPercent: 0, stagger: 0.12, duration: 0.575 }, "<")
          .fromTo(menuLinks, { yPercent: 140, rotate: 10 }, { yPercent: 0, rotate: 0, stagger: 0.05 }, "<+=0.35");

        if (fadeTargets.length) {
          tl.fromTo(
            fadeTargets,
            { autoAlpha: 0, yPercent: 50 },
            { autoAlpha: 1, yPercent: 0, stagger: 0.04, clearProps: "all" },
            "<+=0.2"
          );
        }
      } else {
        if (navWrap) navWrap.setAttribute("data-nav", "closed");

        tl.to(overlay, { autoAlpha: 0 })
          .to(menu, { xPercent: 120, duration: 0.5 }, "<")
          .set(navWrap, { display: "none" });
      }
    }, containerRef);

    return () => ctx.revert();
  }, [isOpen]);

  // keydown Escape handling
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  const handleNavClick = (e: React.MouseEvent, path: string, sectionId: string) => {
    e.preventDefault();
    onClose();

    if (window.location.pathname === "/") {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        window.history.pushState(null, "", path);
      }
    } else {
      window.location.href = path;
    }
  };

  return (
    <div ref={containerRef}>
      <section className="fullscreen-menu-container">
        <div data-nav="closed" className="nav-overlay-wrapper">
          <div className="overlay" onClick={onClose}></div>
          <nav className="menu-content">
            <div className="menu-bg">
              <div className="backdrop-layer first"></div>
              <div className="backdrop-layer second"></div>
              <div className="backdrop-layer"></div>

              {/* Ambient backdrop shapes */}
              <div className="ambient-background-shapes">
                {/* Shape 1: Floating circles */}
                <svg className="bg-shape bg-shape-1" viewBox="0 0 400 400" fill="none">
                  <circle className="shape-element" cx="80" cy="120" r="40" fill="rgba(99,102,241,0.15)" />
                  <circle className="shape-element" cx="300" cy="80" r="60" fill="rgba(139,92,246,0.12)" />
                  <circle className="shape-element" cx="200" cy="300" r="80" fill="rgba(236,72,153,0.1)" />
                  <circle className="shape-element" cx="350" cy="280" r="30" fill="rgba(99,102,241,0.15)" />
                </svg>

                {/* Shape 2: Wave pattern */}
                <svg className="bg-shape bg-shape-2" viewBox="0 0 400 400" fill="none">
                  <path
                    className="shape-element"
                    d="M0 200 Q100 100, 200 200 T 400 200"
                    stroke="rgba(99,102,241,0.2)"
                    strokeWidth="60"
                    fill="none"
                  />
                  <path
                    className="shape-element"
                    d="M0 280 Q100 180, 200 280 T 400 280"
                    stroke="rgba(139,92,246,0.15)"
                    strokeWidth="40"
                    fill="none"
                  />
                </svg>

                {/* Shape 3: Grid dots */}
                <svg className="bg-shape bg-shape-3" viewBox="0 0 400 400" fill="none">
                  <circle className="shape-element" cx="50" cy="50" r="8" fill="rgba(99,102,241,0.3)" />
                  <circle className="shape-element" cx="150" cy="50" r="8" fill="rgba(139,92,246,0.3)" />
                  <circle className="shape-element" cx="250" cy="50" r="8" fill="rgba(236,72,153,0.3)" />
                  <circle className="shape-element" cx="350" cy="50" r="8" fill="rgba(99,102,241,0.3)" />
                  <circle className="shape-element" cx="100" cy="150" r="12" fill="rgba(139,92,246,0.25)" />
                  <circle className="shape-element" cx="200" cy="150" r="12" fill="rgba(236,72,153,0.25)" />
                  <circle className="shape-element" cx="300" cy="150" r="12" fill="rgba(99,102,241,0.25)" />
                  <circle className="shape-element" cx="50" cy="250" r="10" fill="rgba(236,72,153,0.3)" />
                  <circle className="shape-element" cx="150" cy="250" r="10" fill="rgba(99,102,241,0.3)" />
                  <circle className="shape-element" cx="250" cy="250" r="10" fill="rgba(139,92,246,0.3)" />
                  <circle className="shape-element" cx="350" cy="250" r="10" fill="rgba(236,72,153,0.3)" />
                  <circle className="shape-element" cx="100" cy="350" r="6" fill="rgba(99,102,241,0.3)" />
                  <circle className="shape-element" cx="200" cy="350" r="6" fill="rgba(139,92,246,0.3)" />
                  <circle className="shape-element" cx="300" cy="350" r="6" fill="rgba(236,72,153,0.3)" />
                </svg>

                {/* Shape 4: Organic blobs */}
                <svg className="bg-shape bg-shape-4" viewBox="0 0 400 400" fill="none">
                  <path
                    className="shape-element"
                    d="M100 100 Q150 50, 200 100 Q250 150, 200 200 Q150 250, 100 200 Q50 150, 100 100"
                    fill="rgba(99,102,241,0.12)"
                  />
                  <path
                    className="shape-element"
                    d="M250 200 Q300 150, 350 200 Q400 250, 350 300 Q400 250, 350 300 Q300 350, 250 300 Q200 250, 250 200"
                    fill="rgba(236,72,153,0.1)"
                  />
                </svg>

                {/* Shape 5: Diagonal lines */}
                <svg className="bg-shape bg-shape-5" viewBox="0 0 400 400" fill="none">
                  <line className="shape-element" x1="0" y1="100" x2="300" y2="400" stroke="rgba(99,102,241,0.15)" strokeWidth="30" />
                  <line className="shape-element" x1="100" y1="0" x2="400" y2="300" stroke="rgba(139,92,246,0.12)" strokeWidth="25" />
                  <line className="shape-element" x1="200" y1="0" x2="400" y2="200" stroke="rgba(236,72,153,0.1)" strokeWidth="20" />
                </svg>
              </div>
            </div>

            <div className="menu-content-wrapper">
              {/* Header inside side navigation */}
              <div className="flex items-center justify-between" data-menu-fade>
                <Link href="/" onClick={onClose} className="text-xl font-bold tracking-tight text-primary">
                  hack<span className="text-accent">X</span>
                </Link>
                <div className="flex items-center gap-1.5">
                  {/* In-dialogue Theme Toggle */}
                  <ThemeToggle className="size-9 text-primary/70 hover:text-primary" />
                  
                  {/* Close button */}
                  <button
                    onClick={onClose}
                    className="flex size-9 items-center justify-center rounded-full bg-primary/[0.06] hover:bg-primary/[0.12] transition-colors text-primary cursor-pointer"
                    aria-label="Close menu"
                  >
                    <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Navigation Menu List */}
              <ul className="menu-list">
                <li className="menu-list-item" data-shape="1">
                  <Link href="/#about" onClick={(e) => handleNavClick(e, "/#about", "about")} className="nav-link w-inline-block">
                    <span className="nav-link-text">About</span>
                    <div className="nav-link-hover-bg"></div>
                  </Link>
                </li>
                <li className="menu-list-item" data-shape="2">
                  <Link href="/#courses" onClick={(e) => handleNavClick(e, "/#courses", "courses")} className="nav-link w-inline-block">
                    <span className="nav-link-text">Courses</span>
                    <div className="nav-link-hover-bg"></div>
                  </Link>
                </li>
                <li className="menu-list-item" data-shape="3">
                  <Link href="/#method" onClick={(e) => handleNavClick(e, "/#method", "method")} className="nav-link w-inline-block">
                    <span className="nav-link-text">How you learn</span>
                    <div className="nav-link-hover-bg"></div>
                  </Link>
                </li>
                <li className="menu-list-item" data-shape="4">
                  <Link href="/#instructor" onClick={(e) => handleNavClick(e, "/#instructor", "instructor")} className="nav-link w-inline-block">
                    <span className="nav-link-text">Meet your Instructor</span>
                    <div className="nav-link-hover-bg"></div>
                  </Link>
                </li>
                <li className="menu-list-item" data-shape="5">
                  <Link href="/#faq" onClick={(e) => handleNavClick(e, "/#faq", "faq")} className="nav-link w-inline-block">
                    <span className="nav-link-text">FAQ</span>
                    <div className="nav-link-hover-bg"></div>
                  </Link>
                </li>
              </ul>

              {/* User Account / Social Logins section */}
              <div className="menu-auth-section" data-menu-fade>
                {!me?.email ? (
                  <div className="border-t border-border pt-4">
                    <div className="flex flex-col gap-2.5">
                      <form action={signInWithGoogle} className="w-full">
                        <input type="hidden" name="redirectTo" value="/learn" />
                        <LiquidButton
                          type="submit"
                          variant="cool"
                          size="md"
                          className="w-full justify-center gap-3 text-foreground"
                        >
                          <GoogleColorMark className="size-4 shrink-0" />
                          <span>Continue with Google</span>
                        </LiquidButton>
                      </form>
                      <form action={signInWithGitHub} className="w-full">
                        <input type="hidden" name="redirectTo" value="/learn" />
                        <LiquidButton
                          type="submit"
                          variant="cool"
                          size="md"
                          className="w-full justify-center gap-3 text-foreground"
                        >
                          <GitHubMark className="size-4 shrink-0 text-foreground" />
                          <span>Continue with GitHub</span>
                        </LiquidButton>
                      </form>
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-border pt-4 text-primary">
                    <div className="flex items-center gap-3 mb-4">
                      {me.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={me.image} alt="" className="size-9 rounded-full object-cover border border-border" />
                      ) : (
                        <span className="flex size-9 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                          {(me.name || me.email).slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate text-sm text-primary">
                          {me.name || me.email.split("@")[0]}
                        </p>
                        <p className="text-xs text-secondary truncate">{me.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <LiquidButton
                        href="/learn"
                        variant="primary"
                        size="md"
                        className="w-full"
                        onClick={onClose}
                      >
                        Go to Library
                      </LiquidButton>
                      <form
                        action={signOutNow}
                        onSubmit={() => {
                          sessionStorage.setItem("hx-auth-out", "1");
                          clearMe();
                        }}
                      >
                        <LiquidButton
                          type="submit"
                          variant="outline"
                          size="md"
                          className="w-full"
                        >
                          Sign out
                        </LiquidButton>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </nav>
        </div>
      </section>
    </div>
  );
}
