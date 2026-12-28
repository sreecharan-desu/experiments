/**
 * Named computer opponents — Vinirji fictional coaches with illustrated avatars.
 * Strength maps to Level 1–6; names stay stable so rematch and reports match.
 */

export type ComputerLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type ComputerOpponent = {
  level: ComputerLevel;
  name: string;
  photoURL: string;
};

export const COMPUTER_LEVELS: ComputerLevel[] = [1, 2, 3, 4, 5, 6];

function avatarURL(seed: string, backgroundColor: string) {
  const params = new URLSearchParams({
    seed,
    size: "128",
    backgroundColor,
  });
  return `https://api.dicebear.com/9.x/adventurer/png?${params.toString()}`;
}

export const COMPUTER_OPPONENTS: Record<ComputerLevel, ComputerOpponent> = {
  1: { level: 1, name: "Mira", photoURL: avatarURL("vinirji-mira-l1", "ffdfbf") },
  2: { level: 2, name: "Nova", photoURL: avatarURL("vinirji-nova-l2", "c0aede") },
  3: { level: 3, name: "Kai", photoURL: avatarURL("vinirji-kai-l3", "d1d4f9") },
  4: { level: 4, name: "Reed", photoURL: avatarURL("vinirji-reed-l4", "b6e3f4") },
  5: { level: 5, name: "Lyra", photoURL: avatarURL("vinirji-lyra-l5", "ffd5dc") },
  6: { level: 6, name: "Orion", photoURL: avatarURL("vinirji-orion-l6", "c0e6ba") },
};

export function isComputerLevel(value: number): value is ComputerLevel {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 || value === 6;
}

export function computerOpponent(level: number): ComputerOpponent {
  return COMPUTER_OPPONENTS[isComputerLevel(level) ? level : 1];
}

/** Seat stored on computer games. id stays "computer" so avatar lookup skips the engine uid. */
export function computerSeat(level: number) {
  const bot = computerOpponent(level);
  return { id: "computer" as const, name: bot.name, photoURL: bot.photoURL };
}

export function isGenericEngineName(name?: string | null) {
  if (!name?.trim()) return true;
  const trimmed = name.trim();
  return /^chess engine/i.test(trimmed) || trimmed.toLowerCase() === "computer";
}

/** Old saves used "Chess engine level N". New saves store the person name. */
export function displayComputerOpponentName(storedName: string | undefined, level?: number) {
  if (storedName && !isGenericEngineName(storedName)) return storedName;
  return computerOpponent(level ?? 1).name;
}

export function displayComputerOpponentPhoto(
  storedPhoto: string | undefined,
  storedName: string | undefined,
  level?: number,
) {
  if (typeof storedPhoto === "string" && storedPhoto.startsWith("https://")) {
    return storedPhoto;
  }
  const name = displayComputerOpponentName(storedName, level);
  const match = Object.values(COMPUTER_OPPONENTS).find((bot) => bot.name === name);
  return match?.photoURL ?? computerOpponent(level ?? 1).photoURL;
}
