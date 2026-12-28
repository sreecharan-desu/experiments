import { cache } from "react";
import { DynamoUserRepository } from "../repository/DynamoUserRepository";
import { PuzzleService } from "./PuzzleService";
import { listComputerGamesForUser } from "./ComputerGamesService";
import { isProfileHandle, isReservedUsername, normalizeUsername } from "@/lib/username";
import { DEFAULT_RATING } from "@/lib/constants";
import { GAMES_FETCH_CAP } from "@/lib/pagination";
import { PUZZLE_MODES, type PuzzleMode, type PuzzleRun } from "../types/Puzzle";
import type { UserProfile } from "../types/User";
import type { PublicPlayerProfile } from "../types/PublicProfile";
import { resolvePlayerPhoto } from "../playerPhotos";

const users = new DynamoUserRepository();
const DEFAULT_RATINGS = {
  bullet: DEFAULT_RATING,
  blitz: DEFAULT_RATING,
  rapid: DEFAULT_RATING,
  classical: DEFAULT_RATING,
};

function summarizePuzzles(runs: PuzzleRun[]): PublicPlayerProfile["puzzles"] {
  const playable = runs.filter((run) => run.mode in PUZZLE_MODES);
  const bestByMode = new Map<PuzzleMode, number>();
  let solved = 0;
  let bestStreak = 0;
  for (const run of playable) {
    solved += run.solved;
    bestStreak = Math.max(bestStreak, run.bestStreak);
    bestByMode.set(run.mode, Math.max(bestByMode.get(run.mode) ?? 0, run.score));
  }

  return {
    solved,
    runs: playable.length,
    bestStreak,
    bestByMode: (Object.keys(PUZZLE_MODES) as PuzzleMode[]).map((mode) => ({
      mode,
      name: PUZZLE_MODES[mode].name,
      score: bestByMode.get(mode) ?? 0,
    })),
    recent: playable.slice(0, GAMES_FETCH_CAP).map((run) => ({
      mode: run.mode,
      score: run.score,
      solved: run.solved,
      missed: run.missed,
      bestStreak: run.bestStreak,
      createdAt: run.createdAt,
      fen: run.lastFen,
    })),
  };
}

async function resolvePublicUser(rawUsername: string): Promise<UserProfile | null> {
  const username = normalizeUsername(rawUsername);
  if (!username || isReservedUsername(username) || !isProfileHandle(username)) {
    return null;
  }
  return users.getUserByUsername(username);
}

async function toCard(profile: UserProfile): Promise<PublicProfileCard> {
  return {
    username: profile.username,
    name: profile.name || profile.username,
    photoURL: await resolvePlayerPhoto({
      uid: profile.uid,
      username: profile.username,
      stored: profile.photoURL,
    }),
    organisation: profile.organisation,
    isBot: profile.isBot,
    ratings: profile.ratings ?? DEFAULT_RATINGS,
    puzzleRating: profile.puzzleRating ?? DEFAULT_RATING,
  };
}

export type PublicProfileCard = {
  username: string;
  name: string;
  photoURL?: string;
  organisation?: string;
  isBot?: boolean;
  ratings: PublicPlayerProfile["ratings"];
  puzzleRating: number;
};

/** Ratings and identity only — used by the Open Graph image so crawlers stay fast. */
export async function loadPublicProfileCard(rawUsername: string): Promise<PublicProfileCard | null> {
  const profile = await resolvePublicUser(rawUsername);
  return profile ? await toCard(profile) : null;
}

export async function loadPublicProfile(rawUsername: string): Promise<PublicPlayerProfile | null> {
  const profile = await resolvePublicUser(rawUsername);
  if (!profile) return null;

  const card = await toCard(profile);
  const runs = await PuzzleService.history(profile.uid).catch(() => []);
  const games = await listComputerGamesForUser(profile.uid, GAMES_FETCH_CAP).catch(() => []);
  const record = {
    wins: games.filter((game) => game.result === "win").length,
    losses: games.filter((game) => game.result === "loss").length,
    draws: games.filter((game) => game.result === "draw").length,
    played: games.length,
  };

  return {
    ...card,
    uid: profile.uid,
    createdAt: profile.createdAt,
    puzzles: summarizePuzzles(runs),
    games,
    record,
  };
}

/** Dedupes metadata + page reads in one RSC request. */
export const loadPublicProfileCached = cache(loadPublicProfile);
