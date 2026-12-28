/**
 * LocalStorage utilities for game state persistence
 */

export interface SavedGameState {
  fen: string;
  moveList: string[];
  difficulty: 1 | 2 | 3 | 4 | 5 | 6;
  playerColor: 'white' | 'black';
  whiteTime: number;
  blackTime: number;
  hintsUsed: number;
  savedAt: number;
}

const STORAGE_KEY = 'vinirji_game_state';
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Save game state to localStorage
 */
export function saveGameState(state: SavedGameState): void {
  try {
    const data = JSON.stringify({ ...state, savedAt: Date.now() });
    localStorage.setItem(STORAGE_KEY, data);
  } catch (e) {
    console.error('Failed to save game state:', e);
  }
}

/**
 * Load game state from localStorage
 * Returns null if no saved state or if state is too old
 */
export function loadGameState(): SavedGameState | null {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;

    const state = JSON.parse(data) as SavedGameState;

    // Check if saved state is too old
    if (Date.now() - state.savedAt > MAX_AGE_MS) {
      clearGameState();
      return null;
    }

    return state;
  } catch (e) {
    console.error('Failed to load game state:', e);
    return null;
  }
}

/**
 * Clear saved game state
 */
export function clearGameState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear game state:', e);
  }
}
