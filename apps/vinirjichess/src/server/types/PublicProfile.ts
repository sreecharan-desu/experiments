import type { PuzzleMode } from "./Puzzle";

export type PublicPuzzleBest = {
  mode: PuzzleMode;
  name: string;
  score: number;
};

export type PublicPuzzleRun = {
  mode: PuzzleMode;
  score: number;
  solved: number;
  missed: number;
  bestStreak: number;
  createdAt: string;
  fen?: string;
};

export type PublicComputerGame = {
  gameId: string;
  opponent: string;
  opponentLevel?: number;
  myColor: "w" | "b";
  result: "win" | "loss" | "draw";
  score: string;
  moves: number;
  date: string;
  timeControl: string;
  ratingChange?: number;
  fen?: string;
};

export type PublicPlayerProfile = {
  uid: string;
  username: string;
  name: string;
  photoURL?: string;
  organisation?: string;
  createdAt: string;
  isBot?: boolean;
  ratings: {
    bullet: number;
    blitz: number;
    rapid: number;
    classical: number;
  };
  puzzleRating: number;
  puzzles: {
    solved: number;
    runs: number;
    bestStreak: number;
    bestByMode: PublicPuzzleBest[];
    recent: PublicPuzzleRun[];
  };
  games: PublicComputerGame[];
  record: {
    wins: number;
    losses: number;
    draws: number;
    played: number;
  };
};
