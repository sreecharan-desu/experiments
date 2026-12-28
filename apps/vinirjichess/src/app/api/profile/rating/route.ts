import { NextResponse } from "next/server";
import { requireUid } from "@/server/auth";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { calculateNewRating, getOpponentRating } from "@/lib/eloCalculator";

const userService = new UserService(new DynamoUserRepository());

/**
 * POST /api/profile/rating
 * Update user rating after a computer game
 *
 * Body: {
 *   gameId: string,
 *   result: 'win' | 'loss' | 'draw',
 *   opponentLevel: 1 | 2 | 3 | 4 | 5 | 6
 * }
 */
export async function POST(req: Request) {
  try {
    const uid = await requireUid(req);

    const body = await req.json();
    const { gameId, result, opponentLevel } = body;

    // Validate input
    if (!gameId || !result || !opponentLevel) {
      return NextResponse.json(
        { error: "Missing required fields: gameId, result, opponentLevel" },
        { status: 400 }
      );
    }

    if (!['win', 'loss', 'draw'].includes(result)) {
      return NextResponse.json(
        { error: "Invalid result. Must be 'win', 'loss', or 'draw'" },
        { status: 400 }
      );
    }

    if (![1, 2, 3, 4, 5, 6].includes(opponentLevel)) {
      return NextResponse.json(
        { error: "Invalid opponentLevel. Must be 1 through 6" },
        { status: 400 }
      );
    }

    // Get current user profile
    const profile = await userService.getUser(uid);
    if (!profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    // Get current rapid rating (used for computer games)
    const currentRating = profile.ratings.rapid;
    const opponentRating = getOpponentRating(opponentLevel);

    // Calculate new rating
    const newRating = calculateNewRating(currentRating, opponentRating, result);
    const ratingChange = newRating - currentRating;

    // Update user profile with new rating
    const updatedProfile = {
      ...profile,
      ratings: {
        ...profile.ratings,
        rapid: newRating,
      },
    };

    await userService.updateUser(updatedProfile);

    if (process.env.NODE_ENV === 'development') {
      console.log(`[rating] Rating updated: ${currentRating} -> ${newRating} (${ratingChange >= 0 ? '+' : ''}${ratingChange})`);
    }

    return NextResponse.json({
      success: true,
      oldRating: currentRating,
      newRating,
      ratingChange,
      opponentRating,
    });
  } catch (err: unknown) {
    console.error("[rating] error:", err);
    return NextResponse.json(
      { error: "Failed to update rating" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/profile/rating
 * Get current user ratings
 */
export async function GET(req: Request) {
  const token = req.headers.get("Authorization")?.split("Bearer ")[1];
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const uid = await requireUid(req);
    const profile = await userService.getUser(uid);

    if (!profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    return NextResponse.json({
      ratings: profile.ratings,
    });
  } catch (err: unknown) {
    console.error("[rating] error:", err);
    return NextResponse.json({ error: "Failed to fetch rating" }, { status: 500 });
  }
}
