/** Deterministic crest / banner identity from a name (+ optional description). */

export const ENTITY_WELLS = [
  "well-gold",
  "well-orange",
] as const;

export type EntityWell = (typeof ENTITY_WELLS)[number];

/** Cream / gold only — matches Vinirji elite chrome (no candy blue/purple). */
const GRADIENTS: Array<[string, string, string]> = [
  ["#fff6df", "#22c55e", "#e8a317"],
  ["#ffe9b8", "#ffcc33", "#d97706"],
  ["#fff1c9", "#f5c518", "#c9920a"],
  ["#ffefd0", "#fdba74", "#e9892a"],
];

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function entityKey(name: string, description?: string | null) {
  return `${name.trim().toLowerCase()}|${(description ?? "").trim().toLowerCase()}`;
}

export function entityWell(name: string, description?: string | null): EntityWell {
  return ENTITY_WELLS[hashString(entityKey(name, description)) % ENTITY_WELLS.length];
}

export function entityInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
  return (name.trim().slice(0, 2) || "?").toUpperCase();
}

export function entityGradient(name: string, description?: string | null) {
  const [a, b, c] = GRADIENTS[hashString(entityKey(name, description)) % GRADIENTS.length]!;
  return {
    backgroundImage: `linear-gradient(135deg, ${a} 0%, ${b} 48%, ${c} 100%)`,
  } as const;
}

/** Soft ink pattern overlay for banners — CSS only, no assets. */
export function entityPatternOpacity(name: string) {
  return 0.08 + (hashString(name) % 7) * 0.01;
}
