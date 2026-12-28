import { NextResponse } from "next/server";
import { requireUid } from "@/server/auth";
import { DynamoService } from "@/server/aws/dynamoService";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { getOpponentRating } from "@/lib/eloCalculator";
import { isCustomStartFen } from "@/lib/computerPersonality";
import { verifyGame, calculateVerifiedRatingChange } from "@/lib/gameVerifier";
import { createChess, sanitizeStoredMoves } from "@/lib/chessMoves";
import {
  validateGameId,
  validateOpponentLevel,
  validatePlayerColor,
  validateHintsUsed,
} from "@/lib/validation";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";
import { ratingCategory } from "@/lib/timeControl";
import { resolvePlayerPhoto } from "@/server/playerPhotos";
import { computerSeat } from "@/lib/computerOpponents";

const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";
const userService = new UserService(new DynamoUserRepository());

/**
 * POST /api/games/save
 * Save a computer game with rating updates
 *
 * Body: {
 *   gameId: string,
 *   moves: Array<{ san: string, from?: string, to?: string }>,
 *   fen: string,
 *   pgn: string,
 *   result: { result: 'white' | 'black' | 'draw', reason: string },
 *   opponentLevel: 1 | 2 | 3 | 4 | 5 | 6,
 *   playerColor: 'white' | 'black',
 *   hintsUsed?: number
 * }
 */
export async function POST(req: Request) {
  // Rate limiting
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(`game-save:${ip}`, RATE_LIMITS.GAME_SAVE);

  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Too many game saves. Please slow down." },
      {
        status: 429,
        headers: {
          'X-RateLimit-Limit': rateLimit.limit.toString(),
          'X-RateLimit-Remaining': rateLimit.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimit.reset).toISOString(),
        },
      }
    );
  }
  try {
    const uid = await requireUid(req);

    const body = await req.json();
    const { gameId, moves, result, opponentLevel, playerColor, hintsUsed } = body;

    let startFen: string | null = null;
    if (typeof body.startFen === "string" && body.startFen.trim()) {
      try {
        startFen = createChess(body.startFen).fen();
      } catch {
        return NextResponse.json({ error: "Invalid start position" }, { status: 400 });
      }
    }

    // Which rating bucket this game belongs to. Untimed games are classical.
    const timeControl = {
      initial: Number(body.timeControl?.initial ?? 0),
      increment: Number(body.timeControl?.increment ?? 0),
    };
    if (
      !Number.isFinite(timeControl.initial) ||
      !Number.isFinite(timeControl.increment) ||
      timeControl.initial < 0 ||
      timeControl.increment < 0
    ) {
      return NextResponse.json({ error: "Invalid time control" }, { status: 400 });
    }
    const category = ratingCategory(timeControl);

    // Validate gameId
    const gameIdValidation = validateGameId(gameId);
    if (!gameIdValidation.isValid) {
      return NextResponse.json({ error: gameIdValidation.error }, { status: 400 });
    }

    const moveValidation = sanitizeStoredMoves(moves);
    if (!moveValidation.ok) {
      return NextResponse.json({ error: moveValidation.error }, { status: 400 });
    }

    if (
      !result ||
      typeof result !== "object" ||
      typeof result.result !== "string" ||
      typeof result.reason !== "string"
    ) {
      return NextResponse.json({ error: "Invalid result format" }, { status: 400 });
    }

    // Validate opponent level
    const levelValidation = validateOpponentLevel(opponentLevel);
    if (!levelValidation.isValid) {
      return NextResponse.json({ error: levelValidation.error }, { status: 400 });
    }

    // Validate player color
    const colorValidation = validatePlayerColor(playerColor);
    if (!colorValidation.isValid) {
      return NextResponse.json({ error: colorValidation.error }, { status: 400 });
    }

    // Validate hints used
    const hintsValidation = validateHintsUsed(hintsUsed);
    if (!hintsValidation.isValid) {
      return NextResponse.json({ error: hintsValidation.error }, { status: 400 });
    }

    // SERVER-SIDE GAME VERIFICATION - prevents rating manipulation
    const verification = verifyGame(moveValidation.moves, result, startFen);

    if (!verification.isValid) {
      console.error("[game/save] verification failed", {
        uid,
        gameId: typeof gameId === "string" ? gameId : undefined,
        error: verification.error,
      });
      return NextResponse.json(
        { error: "This game could not be saved.", code: "VERIFICATION_FAILED" },
        { status: 400 },
      );
    }

    // Get user profile for rating
    const profile = await userService.getUser(uid);
    if (!profile) {
      return NextResponse.json(
        { error: "Complete your profile on the home page before saving games.", code: "PROFILE_REQUIRED" },
        { status: 404 },
      );
    }

    const currentRating = profile.ratings[category];
    const opponentRating = getOpponentRating(
      isCustomStartFen(startFen) ? 6 : (levelValidation.sanitized as number),
    );

    // Calculate rating using VERIFIED result (not client-provided)
    const { ratingChange } = calculateVerifiedRatingChange(
      currentRating,
      opponentRating,
      verification.actualResult!,
      playerColor
    );

    const newRating = currentRating + ratingChange;

    const photo = await resolvePlayerPhoto({ uid, stored: profile.photoURL });
    const humanSeat = {
      id: uid,
      name: profile.username,
      ...(photo ? { photoURL: photo } : {}),
    };

    // Save game with rating information (using verified FEN/PGN)
    const gameData = {
      gameId: gameIdValidation.sanitized,
      userId: uid, // Add top-level userId for GSI query
      white: playerColor === 'white'
        ? humanSeat
        : computerSeat(opponentLevel),
      black: playerColor === 'black'
        ? humanSeat
        : computerSeat(opponentLevel),
      moves: moveValidation.moves,
      fen: verification.finalFen, // Use server-verified FEN
      pgn: verification.finalPgn, // Use server-verified PGN
      status: 'finished',
      result: {
        result: verification.actualResult,
        reason: verification.actualReason,
      },
      timeControl,
      category,
      createdAt: new Date().toISOString(),
      playerRating: currentRating,
      newRating,
      ratingChange,
      opponentRating,
      opponentLevel,
      hintsUsed: hintsValidation.sanitized || 0,
    };

    // ATOMIC TRANSACTION: Save game only if it doesn't exist (prevents duplicates)
    try {
      await DynamoService.putItemIfNotExists(GAMES_TABLE, gameData, 'gameId');
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'ConditionalCheckFailedException') {
        // Game already exists - this is idempotent, just return success
        return NextResponse.json({
          success: true,
          gameId: gameIdValidation.sanitized,
          oldRating: currentRating,
          newRating,
          ratingChange,
          note: 'Game already saved',
        });
      }
      throw err;
    }

    // Update user rating only after successful game save
    const updatedProfile = {
      ...profile,
      ratings: {
        ...profile.ratings,
        [category]: newRating,
      },
    };
    await userService.updateUser(updatedProfile);

    if (process.env.NODE_ENV === 'development') {
      console.log(
        `[game/save] Rating change: ${currentRating} -> ${newRating} (${ratingChange >= 0 ? '+' : ''}${ratingChange})`
      );
    }

    return NextResponse.json({
      success: true,
      gameId: gameIdValidation.sanitized,
      category,
      oldRating: currentRating,
      newRating,
      ratingChange,
    });
  } catch (err: unknown) {
    console.error("[game/save] error:", err);
    return NextResponse.json(
      { error: "Failed to save game" },
      { status: 500 }
    );
  }
}
