import { DynamoService } from "../aws/dynamoService";
import { finalFenFromStored } from "@/lib/gameFen";
import { timeControlLabel } from "@/lib/timeControl";
import { displayComputerOpponentName } from "@/lib/computerOpponents";

const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";

export type StoredComputerGame = {
  gameId: string;
  userId?: string;
  white: { id: string; name: string; photoURL?: string } | null;
  black: { id: string; name: string; photoURL?: string } | null;
  moves?: Array<{ san: string; from?: string; to?: string }>;
  fen?: string;
  pgn?: string;
  status: string;
  result: { result: string; reason: string } | null;
  timeControl?: { initial: number; increment: number };
  createdAt: string;
  ratingChange?: number;
  newRating?: number;
  opponentRating?: number;
  opponentLevel?: number;
  accuracy?: number;
  analysis?: unknown;
};

export function isComputerGame(game: {
  white?: { id?: string } | null;
  black?: { id?: string } | null;
  opponentLevel?: number;
}) {
  return (
    game.white?.id === "computer" ||
    game.black?.id === "computer" ||
    typeof game.opponentLevel === "number"
  );
}

export function summarizeComputerGame(game: StoredComputerGame, uid: string) {
  const isWhite = game.white?.id === uid;
  const myColor: "w" | "b" = isWhite ? "w" : "b";
  const rawOpponent = isWhite ? game.black?.name ?? "Computer" : game.white?.name ?? "Computer";
  const opponent = displayComputerOpponentName(rawOpponent, game.opponentLevel);
  let result: "win" | "loss" | "draw" = "draw";
  let score = "½-½";
  if (game.result?.result === "white") {
    result = isWhite ? "win" : "loss";
    score = isWhite ? "1-0" : "0-1";
  } else if (game.result?.result === "black") {
    result = isWhite ? "loss" : "win";
    score = isWhite ? "0-1" : "1-0";
  }
  return {
    gameId: game.gameId,
    opponent,
    opponentLevel: game.opponentLevel,
    myColor,
    result,
    score,
    moves: game.moves?.length ?? 0,
    date: game.createdAt ? new Date(game.createdAt).toISOString().slice(0, 10) : "",
    timeControl: timeControlLabel(game.timeControl),
    ratingChange: game.ratingChange,
    fen: finalFenFromStored(game),
  };
}

export async function listComputerGamesForUser(uid: string, limit = 25) {
  const items = await DynamoService.query<StoredComputerGame>(
    GAMES_TABLE,
    "UserGamesIndex",
    "userId = :uid",
    { ":uid": uid },
    { scanIndexForward: false, limit: Math.max(limit * 2, 80) },
  );
  return items
    .filter((game) => game.status === "finished" && isComputerGame(game))
    .slice(0, limit)
    .map((game) => summarizeComputerGame(game, uid));
}

export async function getPublicComputerGame(gameId: string) {
  const game = await DynamoService.getItem<StoredComputerGame>(GAMES_TABLE, { gameId });
  if (!game || game.status !== "finished" || !isComputerGame(game)) return null;
  return game;
}
