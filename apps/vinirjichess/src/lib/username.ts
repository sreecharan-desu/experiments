import { MAX_USERNAME_LENGTH, MIN_USERNAME_LENGTH } from "./constants";

/** First-level app routes and names that must not become profile URLs. */
const RESERVED = new Set([
  "about",
  "account",
  "admin",
  "analysis",
  "api",
  "app",
  "assets",
  "auth",
  "blog",
  "coach",
  "computer",
  "dashboard",
  "explore",
  "favicon",
  "health",
  "help",
  "home",
  "icon",
  "invite",
  "join",
  "lab",
  "learn",
  "live",
  "lobby",
  "login",
  "manifest",
  "me",
  "messages",
  "news",
  "next",
  "notifications",
  "og",
  "opengraph-image",
  "play",
  "privacy",
  "profile",
  "public",
  "puzzles",
  "register",
  "report",
  "robots",
  "search",
  "settings",
  "signup",
  "sitemap",
  "static",
  "support",
  "sw",
  "teams",
  "terms",
  "tournaments",
  "u",
  "user",
  "users",
  "www",
]);

export function normalizeUsername(raw: string) {
  return raw.trim().toLowerCase();
}

export function isReservedUsername(username: string) {
  return RESERVED.has(normalizeUsername(username));
}

/** True when this handle can be a public profile URL. */
export function isProfileHandle(username: string | null | undefined) {
  const handle = username?.trim() ?? "";
  if (!handle) return false;
  if (handle === "computer" || handle === "unknown" || handle === "White" || handle === "Black") {
    return false;
  }
  return /^[a-zA-Z0-9_]{1,20}$/.test(handle) && !isReservedUsername(handle);
}

export function profilePath(username: string) {
  return `/${encodeURIComponent(normalizeUsername(username))}`;
}

export function usernameRulesHint() {
  return `${MIN_USERNAME_LENGTH}–${MAX_USERNAME_LENGTH} letters, numbers, or underscores. Must start with a letter.`;
}
