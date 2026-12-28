/**
 * Server-side game verification to prevent cheating and rating manipulation
 */

import { ELO_K_FACTOR } from "@/lib/constants";
import { createChess, playStoredMove, type StoredMove } from "@/lib/chessMoves";

export interface GameVerificationResult {
  isValid: boolean;
  actualResult: "white" | "black" | "draw" | null;
  actualReason: string;
  finalFen: string;
  finalPgn: string;
  error?: string;
}

const FINISHED_BY_CLAIM = new Set(["Resignation", "Time forfeit", "Time out"]);
const WINNERS = new Set(["white", "black"]);
const RESULTS = new Set(["white", "black", "draw"]);

function moveLabel(move: StoredMove) {
  return move.san || `${move.from ?? ""}${move.to ?? ""}`;
}

function invalid(error: string): GameVerificationResult {
  return {
    isValid: false,
    actualResult: null,
    actualReason: "Invalid move",
    finalFen: "",
    finalPgn: "",
    error,
  };
}

/**
 * Verify game by replaying moves and determining actual winner.
 * This prevents clients from faking game results to manipulate ratings.
 */
export function verifyGame(
  moves: StoredMove[],
  claimedResult: { result: string; reason: string },
  startFen?: string | null,
): GameVerificationResult {
  if (!RESULTS.has(claimedResult.result) || !claimedResult.reason) {
    return invalid("Invalid result format");
  }

  try {
    const game = createChess(startFen);

    for (const move of moves) {
      try {
        playStoredMove(game, move);
      } catch {
        return invalid(`Illegal move: ${moveLabel(move)}`);
      }
    }

    let actualResult: "white" | "black" | "draw" | null = null;
    let actualReason = "";

    if (game.isCheckmate()) {
      actualResult = game.turn() === "w" ? "black" : "white";
      actualReason = "Checkmate";
    } else if (game.isStalemate()) {
      actualResult = "draw";
      actualReason = "Stalemate";
    } else if (game.isThreefoldRepetition()) {
      actualResult = "draw";
      actualReason = "Threefold repetition";
    } else if (game.isInsufficientMaterial()) {
      actualResult = "draw";
      actualReason = "Insufficient material";
    } else if (game.isDraw()) {
      actualResult = "draw";
      actualReason = "50-move rule";
    } else if (FINISHED_BY_CLAIM.has(claimedResult.reason)) {
      if (!WINNERS.has(claimedResult.result)) {
        return invalid("Invalid result format");
      }
      actualResult = claimedResult.result as "white" | "black";
      actualReason = claimedResult.reason;
    } else {
      return {
        isValid: false,
        actualResult: null,
        actualReason: "",
        finalFen: "",
        finalPgn: "",
        error: "Game not finished and no valid resignation/timeout reason",
      };
    }

    if (claimedResult.result !== actualResult) {
      return {
        isValid: false,
        actualResult,
        actualReason,
        finalFen: game.fen(),
        finalPgn: game.pgn(),
        error: `Result mismatch: claimed ${claimedResult.result}, actual ${actualResult}`,
      };
    }

    return {
      isValid: true,
      actualResult,
      actualReason,
      finalFen: game.fen(),
      finalPgn: game.pgn(),
    };
  } catch (e) {
    return {
      isValid: false,
      actualResult: null,
      actualReason: "",
      finalFen: "",
      finalPgn: "",
      error: e instanceof Error ? e.message : "Unknown verification error",
    };
  }
}

/**
 * Calculate rating change from verified game result
 */
export function calculateVerifiedRatingChange(
  currentRating: number,
  opponentRating: number,
  actualResult: "white" | "black" | "draw",
  playerColor: "white" | "black",
): { result: "win" | "loss" | "draw"; ratingChange: number } {
  let gameResult: "win" | "loss" | "draw";

  if (actualResult === "draw") {
    gameResult = "draw";
  } else if (actualResult === playerColor) {
    gameResult = "win";
  } else {
    gameResult = "loss";
  }

  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - currentRating) / 400));
  const actualScore = gameResult === "win" ? 1 : gameResult === "draw" ? 0.5 : 0;
  const ratingChange = Math.round(ELO_K_FACTOR * (actualScore - expectedScore));

  return { result: gameResult, ratingChange };
}
