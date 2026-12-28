import { isAvatarPackSrc } from "@/lib/avatarPack";

/** Strip the bot_ prefix from stored handles like bot_meerajoshi. */
export function stripBotPrefix(username: string) {
  return username.replace(/^bot_/, "");
}

/** Prefer profile name; otherwise show a clean handle without bot_. */
export function playerDisplayName(input: { name?: string; username: string }) {
  if (input.name?.trim()) return input.name.trim();
  return stripBotPrefix(input.username);
}

/** Hosted https photos or built-in `/avatars/*.svg` pack paths. */
export function httpsPhotoURL(url?: string | null): string | undefined {
  if (typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://")) return trimmed;
  if (isAvatarPackSrc(trimmed)) return trimmed;
  return undefined;
}

/**
 * Prefer the profile photo (includes chosen pack avatars) over the live Auth
 * Google picture so a deliberate pick is not overridden on every refresh.
 */
export function viewerPhotoURL(
  user?: { photoURL?: string | null } | null,
  profile?: { photoURL?: string | null } | null,
) {
  return httpsPhotoURL(profile?.photoURL) ?? httpsPhotoURL(user?.photoURL);
}

/** Keep query strings on Google photos; allow avatar pack paths. */
export function sanitizePhotoURL(url?: string | null): string | undefined {
  if (typeof url !== "string") return undefined;
  const trimmed = url.trim().slice(0, 512);
  if (isAvatarPackSrc(trimmed)) return trimmed;
  if (!trimmed.startsWith("https://")) return undefined;
  if (/[\s<>]/.test(trimmed)) return undefined;
  return trimmed;
}

/** Up to two initials for avatar fallbacks. */
export function initialsForName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}
