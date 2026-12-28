/** Pure helpers used by the home page. Kept free of React so they can be unit tested. */

export interface ComponentEntry {
  component: string;
  data: any;
}

const REMOTE_KEYS: Array<[string, string]> = [
  ["hero", "EnhancedHeroSection"],
  ["about", "ProfessionalSections"],
  ["announcements", "AnnouncementsPreview"],
  ["help", "ProfessionalHelpSection"],
  ["campaigns", "CurrentFundraiser"],
  ["impact", "StoriesOfImpact"],
  ["gallery", "DriveGallery"],
  ["homepage", "HomePage"],
];

/**
 * Convert the remote content payload into the component list the page renders.
 * Returns null if the payload is incomplete, so callers keep the static fallback.
 * Components the remote payload does not provide (e.g. the urgent alert) are
 * carried over from the fallback instead of being dropped.
 */
export function transformSiteData(
  payload: unknown,
  fallback: ComponentEntry[]
): ComponentEntry[] | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as Record<string, unknown>;
  if (REMOTE_KEYS.some(([key]) => !p[key])) return null;

  const remote = REMOTE_KEYS.map(([key, component]) => ({ component, data: p[key] }));
  const provided = new Set(remote.map((c) => c.component));
  return [...remote, ...fallback.filter((c) => !provided.has(c.component))];
}

/** True if any announcement is marked high priority. Tolerates missing data. */
export function hasUrgentAnnouncement(entries: ComponentEntry[]): boolean {
  const list = entries.find((c) => c.component === "AnnouncementsPreview")?.data?.announcements;
  return Array.isArray(list) && list.some((a) => a?.priority === "high");
}

export const MIN_DONATION = 100;

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Pick the impact phrase for a donation amount. */
export function impactKey(amount: number): "5000+" | "1000-4999" | "default" {
  if (amount >= 5000) return "5000+";
  if (amount >= 1000) return "1000-4999";
  return "default";
}

/** True once the typed buffer contains the admin shortcut word. */
export function matchesAdminShortcut(buffer: string): boolean {
  return buffer.includes("admin");
}

/** Append a key to the rolling buffer; ignores anything but single letters/digits. */
export function appendKey(buffer: string, key: unknown, max = 10): string {
  if (typeof key !== "string") return buffer;
  const char = key.toLowerCase();
  return /^[a-z0-9]$/.test(char) ? (buffer + char).slice(-max) : buffer;
}
