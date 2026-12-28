import { NextResponse } from "next/server";
import { DynamoService } from "@/server/aws/dynamoService";
import { requireUid } from "@/server/auth";
import { GameAnalysis } from "@/lib/gameAnalyzer";
import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { ddbDoc } from "@/server/aws/dynamoClient";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";
import { canScoreGame } from "@/server/gameAccess";

const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";

interface AnalyzeGameRequest {
  gameId: string;
  analysis: GameAnalysis; // Pre-computed analysis from client
  pgn?: string; // Optional, for reference
}

interface StoredGame {
  gameId: string;
  white: { id: string; name: string } | null;
  black: { id: string; name: string } | null;
  moves: Array<{ san: string; from?: string; to?: string }>;
  fen?: string;
  pgn?: string;
  status: string;
  result: { result: string; reason: string } | null;
  timeControl: { initial: number; increment: number };
  createdAt: string;
  tournamentId?: string;
  analysis?: GameAnalysis;
  accuracy?: number;
}

/**
 * POST /api/games/analyze
 *
 * Stores game analysis results in DynamoDB
 *
 * Note: Game analysis runs client-side using Web Workers and Stockfish.
 * This endpoint receives the pre-computed analysis and stores it.
 *
 * Request body:
 * {
 *   gameId: string;
 *   analysis: GameAnalysis; // Pre-computed from client
 *   pgn?: string; // Optional
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   accuracy: number;
 * }
 */
export async function POST(req: Request) {
  // Rate limiting
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(`game-analyze:${ip}`, RATE_LIMITS.GAME_ANALYZE);

  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Too many analysis requests. Please slow down." },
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

  const token = req.headers.get("Authorization")?.split("Bearer ")[1];
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Verify user authentication
    const uid = await requireUid(req);
    const decodedToken = { uid } as { uid: string };
    const uid = decodedToken.uid;

    // Parse request body
    const body: AnalyzeGameRequest = await req.json();
    const { gameId, analysis } = body;

    if (!gameId || !analysis) {
      return NextResponse.json(
        { error: "Missing required fields: gameId and analysis" },
        { status: 400 }
      );
    }

    // Validate analysis structure
    if (!analysis.moves || !analysis.summary || typeof analysis.accuracy !== 'number') {
      return NextResponse.json(
        { error: "Invalid analysis format" },
        { status: 400 }
      );
    }

    // Verify the game exists and user has access to it
    const game = await DynamoService.getItem<StoredGame>(
      GAMES_TABLE,
      { gameId }
    );

    if (!game) {
      return NextResponse.json(
        { error: "Game not found" },
        { status: 404 }
      );
    }

    if (!(await canScoreGame(uid, game))) {
      return NextResponse.json(
        { error: "Access denied: You cannot analyze this game" },
        { status: 403 }
      );
    }

    if (game.analysis) {
      return NextResponse.json({
        success: true,
        accuracy: game.accuracy ?? game.analysis.accuracy,
        stored: true,
      });
    }

    // Update game in DynamoDB with analysis results
    await ddbDoc.send(
      new UpdateCommand({
        TableName: GAMES_TABLE,
        Key: { gameId },
        UpdateExpression: "SET analysis = :analysis, accuracy = :accuracy, analyzedAt = :analyzedAt",
        ExpressionAttributeValues: {
          ":analysis": analysis,
          ":accuracy": analysis.accuracy,
          ":analyzedAt": new Date().toISOString(),
        },
      })
    );

    if (process.env.NODE_ENV === 'development') {
      console.log(`[game-analysis] Saved analysis for game ${gameId}`);
    }

    return NextResponse.json({
      success: true,
      accuracy: analysis.accuracy,
    });
  } catch (err: unknown) {
    console.error("[games/analyze] error:", err);

    return NextResponse.json(
      { error: "Failed to save game analysis" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/games/analyze?gameId=xxx
 *
 * Retrieves existing game analysis from DynamoDB
 */
export async function GET(req: Request) {
  const token = req.headers.get("Authorization")?.split("Bearer ")[1];
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Verify user authentication
    const uid = await requireUid(req);
    const decodedToken = { uid } as { uid: string };
    const uid = decodedToken.uid;

    // Get gameId from query params
    const url = new URL(req.url);
    const gameId = url.searchParams.get("gameId");

    if (!gameId) {
      return NextResponse.json(
        { error: "Missing gameId parameter" },
        { status: 400 }
      );
    }

    // Fetch game from DynamoDB
    const game = await DynamoService.getItem<StoredGame>(
      GAMES_TABLE,
      { gameId }
    );

    if (!game) {
      return NextResponse.json(
        { error: "Game not found" },
        { status: 404 }
      );
    }

    if (!(await canScoreGame(uid, game))) {
      return NextResponse.json(
        { error: "Access denied" },
        { status: 403 }
      );
    }

    if (game.analysis) {
      return NextResponse.json({
        analysis: game.analysis,
        accuracy: game.accuracy || 0,
      });
    }

    return NextResponse.json({ analysis: null, accuracy: 0 });
  } catch (err: unknown) {
    console.error("[games/analyze] GET error:", err);
    return NextResponse.json(
      { error: "Failed to retrieve game analysis" },
      { status: 500 }
    );
  }
}
