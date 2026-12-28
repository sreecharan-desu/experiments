import { NextResponse } from "next/server";
import { getPublicComputerGame } from "@/server/services/ComputerGamesService";
import { attachPlayerPhotos } from "@/server/playerPhotos";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";
import { handleRouteError } from "@/server/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ gameId: string }> },
) {
  try {
    const ip = getClientIp(req);
    const limited = checkRateLimit(`public-game:${ip}`, RATE_LIMITS.PUBLIC_PROFILE);
    if (!limited.success) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    const { gameId } = await params;
    const game = await getPublicComputerGame(gameId);
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    const seated = await attachPlayerPhotos(game);

    return NextResponse.json({
      game: {
        gameId: seated.gameId,
        white: seated.white,
        black: seated.black,
        moves: game.moves ?? [],
        fen: game.fen,
        pgn: game.pgn,
        status: game.status,
        result: game.result,
        timeControl: game.timeControl ?? { initial: 0, increment: 0 },
        createdAt: game.createdAt,
        ratingChange: game.ratingChange,
        newRating: game.newRating,
        opponentRating: game.opponentRating,
        opponentLevel: game.opponentLevel,
      },
    });
  } catch (err) {
    return handleRouteError(err, "games/public");
  }
}
