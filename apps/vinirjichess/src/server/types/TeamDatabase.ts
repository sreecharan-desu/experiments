import type { LessonProgress } from "../repository/LessonRepository";
import type { PuzzleRun } from "./Puzzle";
import type { Team, TeamMember } from "./Team";
import type { Tournament, TournamentEntry, TournamentPairing } from "./Tournament";

/** Profile fields a team leader may see. Push prefs stay off this dump. */
export type TeamDatabaseProfile = {
  uid: string;
  username: string;
  email: string;
  name: string;
  age: number;
  gender: string;
  organisation?: string;
  coach?: string;
  photoURL?: string;
  role?: string;
  ratings: {
    bullet: number;
    blitz: number;
    rapid: number;
    classical: number;
  };
  puzzleRating?: number;
  createdAt: string;
  lastActiveAt?: string;
  isBot?: boolean;
};

export type TeamDatabaseGame = {
  gameId: string;
  white?: { id: string; name: string } | null;
  black?: { id: string; name: string } | null;
  result?: { result: string; reason?: string } | null;
  status?: string;
  pgn?: string;
  fen?: string;
  moves?: number;
  sans?: string[];
  timeControl?: { initial: number; increment: number };
  category?: string;
  tournamentId?: string;
  round?: number;
  createdAt?: string;
  whiteRating?: number;
  blackRating?: number;
  accuracy?: number;
};

export type TeamDatabaseMember = {
  member: TeamMember;
  profile: TeamDatabaseProfile | null;
  lessons: LessonProgress[];
  puzzleRuns: PuzzleRun[];
  games: TeamDatabaseGame[];
};

export type TeamDatabaseEvent = {
  tournament: Tournament;
  entries: TournamentEntry[];
  pairings: TournamentPairing[];
};

export type TeamDatabase = {
  exportedAt: string;
  lessonsTotal: number;
  team: Omit<Team, "inviteCode"> & { inviteCode?: string };
  members: TeamDatabaseMember[];
  /** Unique games across the roster, newest first. */
  games: TeamDatabaseGame[];
  tournaments: TeamDatabaseEvent[];
};
