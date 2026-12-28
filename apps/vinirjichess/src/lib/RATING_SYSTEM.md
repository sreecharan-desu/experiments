# ELO Rating System

This document explains how the ELO rating system is implemented in the chess application.

## Overview

The application uses the standard ELO rating system with a K-factor of 32. Ratings are updated after each computer game based on:
- Player's current rating
- Opponent's rating (based on AI difficulty level)
- Game result (win, loss, or draw)

## AI Difficulty Levels and Ratings

| Level | Rating | Description |
|-------|--------|-------------|
| 1     | 800    | Beginner    |
| 2     | 1200   | Intermediate|
| 3     | 1600   | Advanced    |
| 4     | 2000   | Expert      |

## Rating Calculation

The ELO formula used:
```
newRating = oldRating + K * (actualScore - expectedScore)

where:
- K = 32 (K-factor)
- actualScore = 1.0 (win), 0.5 (draw), 0.0 (loss)
- expectedScore = 1 / (1 + 10^((opponentRating - playerRating) / 400))
```

### Example Rating Changes

For a player rated 1000:

| Opponent Level | Result | Rating Change |
|---------------|--------|---------------|
| Level 1 (800) | Win    | +8            |
| Level 1 (800) | Draw   | -8            |
| Level 1 (800) | Loss   | -24           |
| Level 4 (2000)| Win    | +32           |
| Level 4 (2000)| Draw   | +16           |
| Level 4 (2000)| Loss   | 0             |

**Key insights:**
- Winning against stronger opponents yields more rating gain
- Losing to weaker opponents causes larger rating loss
- The system encourages playing against appropriately challenging opponents

## API Endpoints

### 1. Update Rating After Game

**Endpoint:** `POST /api/profile/rating`

**Request:**
```json
{
  "gameId": "abc123",
  "result": "win",
  "opponentLevel": 2
}
```

**Response:**
```json
{
  "success": true,
  "oldRating": 1000,
  "newRating": 1016,
  "ratingChange": 16,
  "opponentRating": 1200
}
```

### 2. Get Current Ratings

**Endpoint:** `GET /api/profile/rating`

**Response:**
```json
{
  "ratings": {
    "bullet": 800,
    "blitz": 800,
    "rapid": 1016,
    "classical": 800
  }
}
```

### 3. Save Computer Game with Ratings

**Endpoint:** `POST /api/games/save`

**Request:**
```json
{
  "gameId": "abc123",
  "moves": [...],
  "fen": "...",
  "pgn": "...",
  "result": { "result": "white", "reason": "Checkmate" },
  "opponentLevel": 2,
  "playerColor": "white"
}
```

This endpoint automatically:
1. Calculates the rating change
2. Updates the user's rapid rating
3. Saves the game with rating information

## React Hook Usage

### useRating Hook

```typescript
import { useRating } from '@/app/hooks/useRating';

function MyComponent() {
  const { ratings, loading, error, fetchRating, updateRating } = useRating();

  // Fetch ratings on mount
  useEffect(() => {
    fetchRating();
  }, [fetchRating]);

  // Update rating after game
  const handleGameEnd = async (gameId, result, level) => {
    const update = await updateRating(gameId, result, level);
    if (update) {
      console.log(`Rating: ${update.oldRating} -> ${update.newRating}`);
      console.log(`Change: ${update.ratingChange >= 0 ? '+' : ''}${update.ratingChange}`);
    }
  };

  return (
    <div>
      {ratings && <p>Rapid Rating: {ratings.rapid}</p>}
    </div>
  );
}
```

## Database Schema

### Users Table
Each user has a `ratings` object:
```json
{
  "ratings": {
    "bullet": 800,
    "blitz": 800,
    "rapid": 800,
    "classical": 800
  }
}
```

Currently, **rapid rating** is used for all computer games.

### Games Table
Each game includes rating information:
```json
{
  "gameId": "abc123",
  "playerRating": 1000,      // Rating before game
  "newRating": 1016,          // Rating after game
  "ratingChange": 16,         // +/- change
  "opponentRating": 1200,     // AI rating
  "opponentLevel": 2          // 1-4
}
```

## Testing

Run the ELO calculator test to verify calculations:

```bash
node -e "..." # See eloCalculator.test.ts for test code
```

## Integration Checklist

When integrating the rating system into a game screen:

1. **Before Game Starts:**
   - Fetch user's current rating with `useRating().fetchRating()`
   - Display current rating to user
   - User selects difficulty level (1-4)

2. **During Game:**
   - Play game normally
   - Track all moves, FEN, PGN

3. **After Game Ends:**
   - Call `POST /api/games/save` with game data
   - OR call `POST /api/profile/rating` if game is already saved
   - Display rating change to user
   - Show new rating

4. **In Profile/History:**
   - Display rating changes in game history
   - Show rating progression over time
   - Filter games by opponent level if desired

## Notes

- Ratings are updated **immediately** after game completion
- Each computer game updates the **rapid** rating only
- The system prevents negative ratings (minimum 0)
- All rating calculations are rounded to nearest integer
- Consider adding rating history tracking for charts/graphs
