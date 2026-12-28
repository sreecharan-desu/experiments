/**
 * Input validation and sanitization utilities
 */

import {
  MAX_USERNAME_LENGTH,
  MIN_USERNAME_LENGTH,
  MAX_NAME_LENGTH,
  MAX_ORGANIZATION_LENGTH,
} from './constants';
import { isReservedUsername, normalizeUsername } from './username';

export interface ValidationResult<T = string> {
  isValid: boolean;
  error?: string;
  sanitized?: T;
}

/**
 * Sanitize string input - removes dangerous characters
 */
export function sanitizeString(input: string, maxLength: number): string {
  return input
    .trim()
    .slice(0, maxLength)
    .replace(/[<>\"'&]/g, ''); // Remove potential XSS characters
}

/**
 * Validate and sanitize a chosen username for vinirjichess.org/{username}.
 */
export function validateUsername(username: string): ValidationResult {
  if (!username || typeof username !== 'string') {
    return { isValid: false, error: 'Username is required' };
  }

  const sanitized = normalizeUsername(username);

  if (sanitized.length < MIN_USERNAME_LENGTH) {
    return { isValid: false, error: `Username must be at least ${MIN_USERNAME_LENGTH} characters` };
  }

  if (sanitized.length > MAX_USERNAME_LENGTH) {
    return { isValid: false, error: `Username must be ${MAX_USERNAME_LENGTH} characters or less` };
  }

  if (!/^[a-z][a-z0-9_]*$/.test(sanitized)) {
    return {
      isValid: false,
      error: 'Username must start with a letter and can only contain letters, numbers, and underscores',
    };
  }

  if (sanitized.startsWith('bot_')) {
    return { isValid: false, error: 'That username is reserved' };
  }

  if (isReservedUsername(sanitized)) {
    return { isValid: false, error: 'That username is reserved' };
  }

  return { isValid: true, sanitized };
}

/**
 * Validate and sanitize profile name
 */
export function validateName(name: string): ValidationResult {
  if (!name || typeof name !== 'string') {
    return { isValid: false, error: 'Name is required' };
  }

  const sanitized = sanitizeString(name, MAX_NAME_LENGTH);

  if (sanitized.length === 0) {
    return { isValid: false, error: 'Name cannot be empty' };
  }

  return { isValid: true, sanitized };
}

/**
 * Validate and sanitize organization
 */
export function validateOrganization(org: string | undefined): ValidationResult {
  if (!org) {
    return { isValid: true, sanitized: '' };
  }

  if (typeof org !== 'string') {
    return { isValid: false, error: 'Organization must be a string' };
  }

  const sanitized = sanitizeString(org, MAX_ORGANIZATION_LENGTH);
  return { isValid: true, sanitized };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): ValidationResult {
  if (!email || typeof email !== 'string') {
    return { isValid: false, error: 'Email is required' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, error: 'Invalid email format' };
  }

  return { isValid: true, sanitized: email.trim().toLowerCase() };
}

/**
 * Validate opponent level
 */
export function validateOpponentLevel(level: unknown): ValidationResult<number> {
  if (typeof level !== 'number') {
    return { isValid: false, error: 'Opponent level must be a number' };
  }

  if (![1, 2, 3, 4, 5, 6].includes(level)) {
    return { isValid: false, error: 'Opponent level must be 1 through 6' };
  }

  return { isValid: true, sanitized: level };
}

/**
 * Validate player color
 */
export function validatePlayerColor(color: unknown): ValidationResult {
  if (typeof color !== 'string') {
    return { isValid: false, error: 'Player color must be a string' };
  }

  if (!['white', 'black'].includes(color)) {
    return { isValid: false, error: 'Player color must be "white" or "black"' };
  }

  return { isValid: true, sanitized: color };
}

/**
 * Validate game ID format
 */
export function validateGameId(gameId: unknown): ValidationResult {
  if (!gameId || typeof gameId !== 'string') {
    return { isValid: false, error: 'Game ID is required' };
  }

  // Game IDs should follow format: game_<timestamp>_<uid>
  if (!/^game_\d+_.+$/.test(gameId)) {
    return { isValid: false, error: 'Invalid game ID format' };
  }

  if (gameId.length > 100) {
    return { isValid: false, error: 'Game ID too long' };
  }

  return { isValid: true, sanitized: gameId };
}

/**
 * Validate hints used count
 */
export function validateHintsUsed(hints: unknown): ValidationResult<number> {
  if (hints === undefined || hints === null) {
    return { isValid: true, sanitized: 0 };
  }

  if (typeof hints !== 'number') {
    return { isValid: false, error: 'Hints used must be a number' };
  }

  if (hints < 0 || hints > 3) {
    return { isValid: false, error: 'Hints used must be between 0 and 3' };
  }

  return { isValid: true, sanitized: hints };
}
