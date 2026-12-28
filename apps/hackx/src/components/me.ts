"use client";

import type { CourseId } from "@/lib/courses";

export type Me = {
  email: string | null;
  name?: string | null;
  image?: string | null;
  admin: boolean;
  courses?: CourseId[];
};

const AUTH_EVENT = "hx-auth";
const LOGGED_OUT: Me = { email: null, name: null, image: null, admin: false, courses: [] };

let inflight: Promise<Me> | null = null;
let cached: { data: Me; at: number } | null = null;

export function loadMe(force = false): Promise<Me> {
  if (!force && cached) return Promise.resolve(cached.data);
  if (inflight) return inflight;
  inflight = fetch("/api/me", { cache: "no-store" })
    .then((response) => response.json() as Promise<Me>)
    .then((data) => {
      cached = { data, at: Date.now() };
      return data;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function clearMe() {
  cached = { data: LOGGED_OUT, at: Date.now() };
  inflight = null;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
}

export function subscribeMe(onChange: () => void) {
  window.addEventListener(AUTH_EVENT, onChange);
  return () => window.removeEventListener(AUTH_EVENT, onChange);
}
