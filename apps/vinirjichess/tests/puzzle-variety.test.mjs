import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PuzzleRepository } from "../src/server/repository/PuzzleRepository.ts";
import { DynamoService } from "../src/server/aws/dynamoService.ts";

describe("PuzzleRepository - batchNearRating variety & exclusion", () => {
  it("filters out excludeIds", async () => {
    const originalQuery = DynamoService.query;
    try {
      const mockPuzzles = [
        { puzzleId: "p1", rating: 1200, ratingDeviation: 50, plays: 10, themes: [], moves: ["e2e4"] },
        { puzzleId: "p2", rating: 1210, ratingDeviation: 50, plays: 10, themes: [], moves: ["e2e4"] },
        { puzzleId: "p3", rating: 1220, ratingDeviation: 50, plays: 10, themes: [], moves: ["e2e4"] },
        { puzzleId: "p4", rating: 1230, ratingDeviation: 50, plays: 10, themes: [], moves: ["e2e4"] },
        { puzzleId: "p5", rating: 1240, ratingDeviation: 50, plays: 10, themes: [], moves: ["e2e4"] },
      ];
      DynamoService.query = async () => mockPuzzles;

      const excluded = new Set(["p1", "p2"]);
      const result = await PuzzleRepository.batchNearRating(1200, 3, excluded);

      assert.equal(result.length, 3);
      assert.ok(!result.some((p) => excluded.has(p.puzzleId)), "Excluded puzzles must not be returned");
      assert.deepEqual(result.map((p) => p.puzzleId).sort(), ["p3", "p4", "p5"]);
    } finally {
      DynamoService.query = originalQuery;
    }
  });

  it("produces varied ordering rather than strictly deterministic closest rating", async () => {
    const originalQuery = DynamoService.query;
    try {
      // Create 20 puzzles with varying ratings
      const mockPuzzles = Array.from({ length: 20 }, (_, i) => ({
        puzzleId: `p${i}`,
        rating: 1200 + (i % 5) * 10,
        ratingDeviation: 50,
        plays: 10,
        themes: [],
        moves: ["e2e4"],
      }));
      DynamoService.query = async () => mockPuzzles;

      const orderings = new Set();
      for (let i = 0; i < 10; i++) {
        const batch = await PuzzleRepository.batchNearRating(1200, 5);
        orderings.add(batch.map((p) => p.puzzleId).join(","));
      }

      // Over 10 trials with shuffling, we expect more than 1 distinct ordering
      assert.ok(orderings.size > 1, `Expected varied orderings, but got ${orderings.size}`);
    } finally {
      DynamoService.query = originalQuery;
    }
  });
});

