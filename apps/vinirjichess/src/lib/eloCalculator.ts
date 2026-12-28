/**
 * ELO Rating Calculator
 * Implements standard ELO rating system for chess games
 */

import { ELO_K_FACTOR, AI_DIFFICULTY_LEVELS } from './constants';
import { isComputerLevel } from './computerOpponents';

const K_FACTOR = ELO_K_FACTOR;

/**
 * Calculate expected score based on rating difference
 * Formula: 1 / (1 + 10^((opponentRating - playerRating) / 400))
 */
function calculateExpectedScore(playerRating: number, opponentRating: number): number {
  return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
}

/**
 * Calculate new rating after a game
 * @param playerRating - Current player rating
 * @param opponentRating - Opponent's rating
 * @param result - Game result: 'win' (1.0), 'draw' (0.5), or 'loss' (0.0)
 * @returns New rating (rounded to nearest integer)
 */
export function calculateNewRating(
  playerRating: number,
  opponentRating: number,
  result: 'win' | 'loss' | 'draw'
): number {
  const actualScore = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  const expectedScore = calculateExpectedScore(playerRating, opponentRating);
  const ratingChange = K_FACTOR * (actualScore - expectedScore);

  return Math.round(playerRating + ratingChange);
}

/**
 * Get rating change amount (for display purposes)
 */
export function calculateRatingChange(
  playerRating: number,
  opponentRating: number,
  result: 'win' | 'loss' | 'draw'
): number {
  const newRating = calculateNewRating(playerRating, opponentRating, result);
  return newRating - playerRating;
}

/**
 * Get AI opponent rating based on difficulty level
 * @param level - Difficulty level (1-6)
 * @returns Rating for that level
 */
export function getOpponentRating(level: number): number {
  return AI_DIFFICULTY_LEVELS[isComputerLevel(level) ? level : 1].rating;
}
