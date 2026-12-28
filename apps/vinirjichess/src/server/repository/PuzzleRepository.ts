import { DynamoService } from "../aws/dynamoService";
import { ratingBandFor, type Puzzle, type PuzzleRun } from "../types/Puzzle";

const PUZZLES_TABLE = process.env.DDB_PUZZLES_TABLE || "Puzzles";
const RUNS_TABLE = process.env.DDB_PUZZLE_RUNS_TABLE || "PuzzleRuns";

/** In-process cache so a generated batch can still be scored if Dynamo is down. */
const generatedCache = new Map<string, Puzzle>();

export const PuzzleRepository = {
  /**
   * Fetches a batch around the player's rating. DynamoDB has no random
   * access, so this pulls the nearby bands and shuffles in memory — fine at
   * the scale of a single academy.
   */
  async batchNearRating(
    rating: number,
    count: number,
    excludeIds?: (string | null | undefined)[],
  ): Promise<Puzzle[]> {
    const bands = [
      ratingBandFor(rating - 200),
      ratingBandFor(rating),
      ratingBandFor(rating + 200),
      ratingBandFor(rating + 400),
    ];
    const unique = [...new Set(bands)].filter((b) => b >= 0);

    const results = await Promise.all(
      unique.map((band) =>
        DynamoService.query<Puzzle>(
          PUZZLES_TABLE,
          "RatingBandIndex",
          "ratingBand = :b",
          { ":b": band },
          { limit: 120 },
        ).catch(() => [] as Puzzle[]),
      ),
    );

    let source = results.flat();
    if (source.length === 0) return [];

    const excluded = new Set(
      excludeIds instanceof Set
        ? excludeIds
        : (Array.isArray(excludeIds) ? excludeIds : []).filter(
            (id): id is string => typeof id === "string" && id.length > 0,
          ),
    );
    if (excluded.size > 0) {
      const filtered = source.filter((p) => !excluded.has(p.puzzleId));
      if (filtered.length >= count || filtered.length >= Math.min(count, 12)) {
        source = filtered;
      }
    }

    // Fisher-Yates shuffle
    for (let i = source.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [source[i], source[j]] = [source[j], source[i]];
    }

    // Partition into rating buckets so difficulty stays appropriate, but within each bucket it's random
    const close: Puzzle[] = [];
    const medium: Puzzle[] = [];
    const wide: Puzzle[] = [];

    for (const p of source) {
      const diff = Math.abs(p.rating - rating);
      if (diff <= 150) close.push(p);
      else if (diff <= 350) medium.push(p);
      else wide.push(p);
    }

    const picked = [...close, ...medium, ...wide].slice(0, count);

    // Final shuffle so the run has varied difficulty progression
    for (let i = picked.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }

    return picked;
  },

  async put(puzzle: Puzzle) {
    generatedCache.set(puzzle.puzzleId, puzzle);
    try {
      await DynamoService.putItem(PUZZLES_TABLE, puzzle);
    } catch {
      // Local/dev may not have the table; the cache still scores this run.
    }
  },

  async get(puzzleId: string) {
    const cached = generatedCache.get(puzzleId);
    if (cached) return cached;
    try {
      return await DynamoService.getItem<Puzzle>(PUZZLES_TABLE, { puzzleId });
    } catch {
      return null;
    }
  },

  async getMany(puzzleIds: string[]): Promise<Map<string, Puzzle>> {
    const found = new Map<string, Puzzle>();
    const missing: { puzzleId: string }[] = [];
    for (const id of puzzleIds) {
      const cached = generatedCache.get(id);
      if (cached) found.set(id, cached);
      else missing.push({ puzzleId: id });
    }
    if (missing.length > 0) {
      const rows = await DynamoService.getItems<Puzzle>(PUZZLES_TABLE, missing).catch(() => []);
      for (const row of rows) {
        found.set(row.puzzleId, row);
        generatedCache.set(row.puzzleId, row);
      }
    }
    return found;
  },

  async saveRun(run: PuzzleRun) {
    await DynamoService.putItem(RUNS_TABLE, run);
    await this.touchLeaderboard(run);
    return run;
  },

  async leaderboardSummary(mode: PuzzleRun["mode"]): Promise<PuzzleRun[]> {
    const row = await DynamoService.getItem<{ entries?: PuzzleRun[] }>(RUNS_TABLE, {
      userId: `__lb__${mode}`,
      runId: "summary",
    });
    if (row?.entries?.length) return row.entries;
    const backfill = await this.allRuns();
    const best = new Map<string, PuzzleRun>();
    for (const run of backfill.filter((r) => r.mode === mode && !r.userId.startsWith("__lb__"))) {
      const current = best.get(run.userId);
      if (!current || run.score > current.score) best.set(run.userId, run);
    }
    const entries = [...best.values()].sort((a, b) => b.score - a.score).slice(0, 20);
    await DynamoService.putItem(RUNS_TABLE, {
      userId: `__lb__${mode}`,
      runId: "summary",
      entries,
    });
    return entries;
  },

  async touchLeaderboard(run: PuzzleRun) {
    if (run.userId.startsWith("__lb__")) return;
    const key = { userId: `__lb__${run.mode}`, runId: "summary" };
    const row = await DynamoService.getItem<{ entries?: PuzzleRun[] }>(RUNS_TABLE, key);
    const previous = (row?.entries ?? []).find((entry) => entry.userId === run.userId);
    if (previous && previous.score >= run.score) return;
    const entries = [...(row?.entries ?? [])].filter((entry) => entry.userId !== run.userId);
    entries.push(run);
    entries.sort((a, b) => b.score - a.score);
    const top = entries.slice(0, 20);
    await DynamoService.putItem(RUNS_TABLE, { ...key, entries: top });
  },

  async listRuns(userId: string): Promise<PuzzleRun[]> {
    const runs = await DynamoService.queryTable<PuzzleRun>(
      RUNS_TABLE,
      "userId = :u",
      { ":u": userId },
    );
    return runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  /** Used only to backfill the 20-row summary when it is missing. */
  async allRuns(): Promise<PuzzleRun[]> {
    return DynamoService.scan<PuzzleRun>(RUNS_TABLE);
  },
};
