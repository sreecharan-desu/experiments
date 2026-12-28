import { NextResponse } from "next/server";
import { DynamoService } from "@/server/aws/dynamoService";
import { requireUid } from "@/server/auth";
import { isDemoNoAuth } from "@/lib/demoMode";
import { GameAnalysis } from "@/lib/gameAnalyzer";
import { finalFenFromStored } from "@/lib/gameFen";
import { canReviewGame, canScoreGame } from "@/server/gameAccess";
import { attachPlayerPhotos } from "@/server/playerPhotos";
import { displayComputerOpponentName } from "@/lib/computerOpponents";
import { GAMES_PAGE_SIZE, pageMeta, parsePageParams, slicePage } from "@/lib/pagination";

const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";

export interface StoredGame {
  gameId: string;
  userId?: string;           // Top-level userId for GSI query
  white: { id: string; name: string; photoURL?: string } | null;
  black: { id: string; name: string; photoURL?: string } | null;
  moves: Array<{ san: string; from?: string; to?: string }>;
  fen?: string;
  pgn?: string;
  status: string;
  result: { result: string; reason: string } | null;
  timeControl: { initial: number; increment: number };
  createdAt: string;
  tournamentId?: string;
  opponentUserId?: string;
  // Rating information (for computer games)
  playerRating?: number;    // Rating before the game
  newRating?: number;        // Rating after the game
  ratingChange?: number;     // Change in rating (+25, -15, etc)
  opponentRating?: number;   // AI opponent rating (800, 1200, 1600, 2000)
  opponentLevel?: number;    // AI difficulty level (1-4)
  // Analysis information
  analysis?: GameAnalysis;   // Game analysis results
  accuracy?: number;         // Accuracy percentage
  analyzedAt?: string;       // When analysis was completed
}

export interface ProfileGameSummary {
  gameId: string;
  opponent: string;
  myColor: "w" | "b";
  result: "win" | "loss" | "draw";
  score: string;
  moves: number;
  date: string;
  timeControl: string;
  ratingChange?: number;     // Change in rating for this game
  newRating?: number;        // Rating after this game
  opponentRating?: number;   // Opponent rating
  fen?: string;
}

function formatTimeControl(tc: { initial: number; increment: number }): string {
  const min = Math.floor(tc.initial / 60_000);
  const inc = Math.floor(tc.increment / 1000);
  return inc > 0 ? `${min}+${inc}` : `${min} min`;
}

export async function GET(req: Request) {
  try {
    const uid = await requireUid(req);

    const url = new URL(req.url);
    const gameId = url.searchParams.get("gameId");
    const { limit, offset } = parsePageParams(url.searchParams, {
      limit: GAMES_PAGE_SIZE,
      maxLimit: 200,
    });

    if (gameId) {
      // Fetch single game
      const game = await DynamoService.getItem<StoredGame>(GAMES_TABLE, { gameId });

      if (!game) {
        return NextResponse.json({ error: "Game not found" }, { status: 404 });
      }

      if (!(await canReviewGame(uid, game))) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      const seated = await attachPlayerPhotos(game);

      if (!(await canScoreGame(uid, seated))) {
        const { analysis: _analysis, accuracy: _accuracy, analyzedAt: _analyzedAt, ...rest } = seated;
        return NextResponse.json({ game: rest });
      }

      return NextResponse.json({ game: seated });
    }

    // Fetch all games for the user using GSI query
    // Note: GSI should be active in production. Fallback to scan removed for performance.
    let items: StoredGame[] = [];

    items = await DynamoService.query<StoredGame>(
      GAMES_TABLE,
      'UserGamesIndex',
      'userId = :uid',
      { ':uid': uid },
      { scanIndexForward: false } // Newest first
    );

    if (items.length === 0) {
      return NextResponse.json({ games: [] });
    }

    const games: ProfileGameSummary[] = items
      .filter((g) => g.status === "finished" && (g.white || g.black))
      .map((g) => {
        const isWhite = g.white?.id === uid;
        const myColor: "w" | "b" = isWhite ? "w" : "b";
        const rawOpponent = isWhite ? g.black?.name ?? "Unknown" : g.white?.name ?? "Unknown";
        const opponent =
          typeof g.opponentLevel === "number"
            ? displayComputerOpponentName(rawOpponent, g.opponentLevel)
            : rawOpponent;
        const resultObj = g.result;
        let result: "win" | "loss" | "draw" = "draw";
        let score = "½-½";
        if (resultObj?.result === "white") {
          result = isWhite ? "win" : "loss";
          score = isWhite ? "1-0" : "0-1";
        } else if (resultObj?.result === "black") {
          result = isWhite ? "loss" : "win";
          score = isWhite ? "0-1" : "1-0";
        }
        return {
          gameId: g.gameId,
          opponent,
          myColor,
          result,
          score,
          moves: g.moves?.length ?? 0,
          date: g.createdAt ? new Date(g.createdAt).toISOString().slice(0, 10) : "",
          timeControl: g.timeControl ? formatTimeControl(g.timeControl) : "—",
          ratingChange: g.ratingChange,
          newRating: g.newRating,
          opponentRating: g.opponentRating,
          fen: finalFenFromStored(g),
        };
      })
      .sort((a, b) => (b.date > a.date ? 1 : -1));

    // Apply pagination
    const total = games.length;
    const paginatedGames = slicePage(games, limit, offset);

    return NextResponse.json({
      games: paginatedGames,
      pagination: pageMeta(total, limit, offset),
    });
  } catch (err: unknown) {
    if (isDemoNoAuth()) {
      return NextResponse.json({
        games: [],
        pagination: pageMeta(0, GAMES_PAGE_SIZE, 0),
      });
    }
    console.error("[profile/games] error:", err);
    return NextResponse.json({ error: "Failed to load games" }, { status: 500 });
  }
}
