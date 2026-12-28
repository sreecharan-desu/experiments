import { randomUUID } from "crypto";
import { generatePuzzleBatch } from "@/lib/puzzles/generatePuzzles";
import { difficultyForRating, fetchLichessPuzzles } from "@/lib/puzzles/lichess";
import { puzzleIsPlayable, puzzleSolutionIsValid } from "@/lib/puzzles/playable";
import { PuzzleRepository } from "../repository/PuzzleRepository";
import { HttpError } from "../httpError";
import { DEFAULT_RATING } from "@/lib/constants";
import { PUZZLE_MODES, type PuzzleMode, type PuzzleRun } from "../types/Puzzle";
import type { UserProfile } from "../types/User";

/** Rating movement per puzzle; deliberately gentler than game ratings. */
const K_FACTOR = 16;
const DEFAULT_PUZZLE_RATING = DEFAULT_RATING;

function expectedScore(player: number, puzzle: number) {
  return 1 / (1 + 10 ** ((puzzle - player) / 400));
}

export const PuzzleService = {
  async batchFor(profile: UserProfile, count = 40, excludeIds?: string[]) {
    const rating = profile.puzzleRating ?? DEFAULT_PUZZLE_RATING;
    const stored = (await PuzzleRepository.batchNearRating(rating, count, excludeIds)).filter(
      (puzzle) => puzzleIsPlayable(puzzle) && puzzleSolutionIsValid(puzzle),
    );

    // Aim to proactively bring in up to 10 fresh puzzles from Lichess / generation
    // to continuously expand the puzzle database and ensure variety
    const needed = Math.max(0, count - stored.length);
    const targetFresh = Math.min(15, Math.max(needed, 8));

    let live: Awaited<ReturnType<typeof fetchLichessPuzzles>> = [];
    if (targetFresh > 0 || stored.length < count) {
      try {
        live = await fetchLichessPuzzles({
          count: Math.min(20, targetFresh),
          angle: "mix",
          difficulty: difficultyForRating(rating),
        });
      } catch {
        live = [];
      }
    }

    const seen = new Set(stored.map((puzzle) => puzzle.fen));
    const fresh = live.filter((puzzle) => {
      if (seen.has(puzzle.fen)) return false;
      if (!puzzleIsPlayable(puzzle) || !puzzleSolutionIsValid(puzzle)) return false;
      seen.add(puzzle.fen);
      return true;
    });

    const stillNeeded = Math.max(0, count - stored.length - fresh.length);
    const generated =
      stillNeeded > 0
        ? generatePuzzleBatch(stillNeeded, rating).filter((puzzle) => {
            if (seen.has(puzzle.fen)) return false;
            if (!puzzleIsPlayable(puzzle) || !puzzleSolutionIsValid(puzzle)) return false;
            seen.add(puzzle.fen);
            return true;
          })
        : [];

    const extra = [...fresh, ...generated];
    if (extra.length > 0) {
      void Promise.all(
        extra
          .filter((puzzle) => puzzleIsPlayable(puzzle) && puzzleSolutionIsValid(puzzle))
          .map((puzzle) => PuzzleRepository.put(puzzle)),
      ).catch(() => {});
    }

    // Blend stored and fresh puzzles together
    const combined = [...extra, ...stored]
      .filter((puzzle) => puzzleIsPlayable(puzzle) && puzzleSolutionIsValid(puzzle));

    // Fisher-Yates shuffle so fresh and stored puzzles are interleaved
    for (let i = combined.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }

    const puzzles = combined.slice(0, count);
    if (puzzles.length === 0) {
      throw new HttpError("Could not generate a puzzle set. Try again.", 503);
    }

    return { rating, puzzles };
  },

  /**
   * Scores a finished run. The client reports which puzzles it solved, and
   * the rating is recomputed here against the stored puzzle ratings so a
   * tampered client cannot inflate it.
   */
  async recordRun(
    profile: UserProfile,
    input: {
      mode: string;
      durationMs: number;
      results: { puzzleId: string; solved: boolean }[];
    },
  ) {
    const mode = input.mode as PuzzleMode;
    if (!PUZZLE_MODES[mode]) throw new HttpError("Unknown puzzle mode.", 400);

    if (!Array.isArray(input.results)) {
      throw new HttpError("Results must be a list.", 400);
    }
    if (input.results.length > 300) {
      throw new HttpError("Too many results in one run.", 400);
    }

    const config = PUZZLE_MODES[mode];
    const durationMs = Number(input.durationMs);
    if (!Number.isFinite(durationMs) || durationMs < 0) {
      throw new HttpError("Invalid run duration.", 400);
    }

    // Generous ceiling: the clock can be extended by combo bonuses.
    const maxDuration = config.durationMs * 4;
    const clampedDuration = Math.min(durationMs, maxDuration);

    let rating = profile.puzzleRating ?? DEFAULT_PUZZLE_RATING;
    let solved = 0;
    let missed = 0;
    let streak = 0;
    let bestStreak = 0;

    const puzzleIds = input.results.map((entry) => String(entry.puzzleId));
    const puzzles = await PuzzleRepository.getMany(puzzleIds);

    for (const entry of input.results) {
      const puzzle = puzzles.get(String(entry.puzzleId));
      if (!puzzle) continue;

      const score = entry.solved ? 1 : 0;
      rating = Math.round(
        rating + K_FACTOR * (score - expectedScore(rating, puzzle.rating)),
      );

      if (entry.solved) {
        solved += 1;
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
      } else {
        missed += 1;
        streak = 0;
      }
    }

    rating = Math.max(400, Math.min(3000, rating));

    const lastEntry = [...input.results].reverse().find((entry) => puzzles.get(String(entry.puzzleId)));
    const lastPuzzle = lastEntry ? puzzles.get(String(lastEntry.puzzleId)) : undefined;

    const run: PuzzleRun = {
      userId: profile.uid,
      runId: `${Date.now()}_${randomUUID().slice(0, 8)}`,
      mode,
      score: solved,
      solved,
      missed,
      bestStreak,
      durationMs: clampedDuration,
      ratingBefore: profile.puzzleRating ?? DEFAULT_PUZZLE_RATING,
      ratingAfter: rating,
      createdAt: new Date().toISOString(),
      lastFen: lastPuzzle?.fen,
    };

    await PuzzleRepository.saveRun(run);
    return run;
  },

  async history(userId: string) {
    return PuzzleRepository.listRuns(userId);
  },

  /** Best run per player per mode. */
  async leaderboard(mode: PuzzleMode) {
    return PuzzleRepository.leaderboardSummary(mode);
  },
};
