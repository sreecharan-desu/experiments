/**
 * A small, hand-checked puzzle set so the trainer works on a fresh install.
 *
 * Production is seeded from the Lichess puzzle database
 * (scripts/seed-puzzles.mjs), which supplies hundreds of thousands of rated
 * puzzles. These exist so local development and demos are not empty.
 *
 * `fen` is the position with the solver to move. `solution` is a list of UCI
 * moves alternating solver, opponent, solver, ... Every entry is checked by
 * scripts/validate-puzzles.mjs, which requires the line to end in mate or in
 * a material gain.
 */

export interface StarterPuzzle {
  puzzleId: string;
  fen: string;
  solution: string[];
  rating: number;
  themes: string[];
}

export const STARTER_PUZZLES: StarterPuzzle[] = [
  {
    puzzleId: "abc-0001",
    fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1",
    solution: ["a1a8"],
    rating: 600,
    themes: ["backRankMate", "mateIn1"],
  },
  {
    puzzleId: "abc-0002",
    fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
    solution: ["d1d8"],
    rating: 650,
    themes: ["backRankMate", "mateIn1"],
  },
  {
    puzzleId: "abc-0003",
    fen: "2q1k3/8/8/8/4N3/8/8/4K3 w - - 0 1",
    solution: ["e4d6", "e8f8", "d6c8"],
    rating: 900,
    themes: ["fork", "knightFork"],
  },
  {
    puzzleId: "abc-0004",
    fen: "7k/8/6K1/8/8/8/8/R7 w - - 0 1",
    solution: ["a1a8"],
    rating: 700,
    themes: ["mateIn1", "rookEndgame"],
  },
  {
    puzzleId: "abc-0005",
    fen: "2r1k3/8/8/8/4N3/8/8/4K3 w - - 0 1",
    solution: ["e4d6", "e8e7", "d6c8"],
    rating: 850,
    themes: ["fork", "knightFork"],
  },
  {
    puzzleId: "abc-0006",
    fen: "6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1",
    solution: ["d1d8"],
    rating: 620,
    themes: ["backRankMate", "mateIn1"],
  },
  {
    puzzleId: "abc-0007",
    fen: "4k3/4q3/8/8/8/8/4R3/4K3 w - - 0 1",
    solution: ["e2e7", "e8e7"],
    rating: 750,
    themes: ["pin", "exchange"],
  },
  {
    puzzleId: "abc-0008",
    fen: "3qk3/8/8/8/7B/8/8/4K3 w - - 0 1",
    solution: ["h4d8", "e8d8"],
    rating: 800,
    themes: ["exchange", "bishop"],
  },
  {
    puzzleId: "abc-0009",
    fen: "7k/6pp/8/8/8/8/8/5R1K w - - 0 1",
    solution: ["f1f8"],
    rating: 640,
    themes: ["backRankMate", "mateIn1"],
  },
  {
    puzzleId: "abc-0010",
    // Queen on b2 so White is not already in check; Qg2 is mate.
    fen: "8/8/8/8/8/5k2/1q6/7K b - - 0 1",
    solution: ["b2g2"],
    rating: 680,
    themes: ["mateIn1", "queenEndgame"],
  },
  {
    puzzleId: "abc-0011",
    fen: "6k1/5ppp/8/8/8/8/8/1R4K1 w - - 0 1",
    solution: ["b1b8"],
    rating: 610,
    themes: ["backRankMate", "mateIn1"],
  },
  {
    puzzleId: "abc-0012",
    fen: "r1k5/8/8/3N4/8/8/8/4K3 w - - 0 1",
    solution: ["d5b6", "c8d8", "b6a8"],
    rating: 950,
    themes: ["fork", "knightFork"],
  },
  {
    puzzleId: "abc-0013",
    fen: "4k3/8/8/8/8/4n3/8/4R1K1 w - - 0 1",
    solution: ["e1e3"],
    rating: 700,
    themes: ["hangingPiece", "rook"],
  },
  {
    puzzleId: "abc-0014",
    fen: "4k3/8/4K3/8/8/8/8/R7 w - - 0 1",
    solution: ["a1a8"],
    rating: 720,
    themes: ["mateIn1", "opposition"],
  },
  {
    puzzleId: "abc-0015",
    fen: "1r6/8/8/8/5k2/8/8/4K1B1 w - - 0 1",
    solution: ["g1h2", "f4f5", "h2b8"],
    rating: 1150,
    themes: ["skewer", "bishop"],
  },
  {
    puzzleId: "abc-0016",
    fen: "2r3k1/5ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1",
    solution: ["c1c8"],
    rating: 780,
    themes: ["backRankMate", "mateIn1"],
  },
];
