import { Chess } from "chess.js";

export type PgnGame = {
  gameId?: string;
  pgn?: string;
  sans?: string[];
  moves?: Array<{ san: string }>;
  white?: { name?: string } | null;
  black?: { name?: string } | null;
  result?: { result?: string } | null;
  createdAt?: string;
  timeControl?: { initial: number; increment: number };
  tournamentId?: string;
};

function resultToken(result?: { result?: string } | null) {
  if (result?.result === "white") return "1-0";
  if (result?.result === "black") return "0-1";
  if (result?.result === "draw") return "1/2-1/2";
  return "*";
}

function playMoves(chess: Chess, game: PgnGame) {
  if (game.pgn) {
    try {
      chess.loadPgn(game.pgn);
      return;
    } catch {
      /* rebuild from SANs */
    }
  }
  const sans = game.sans ?? game.moves?.map((m) => m.san) ?? [];
  for (const san of sans) {
    try {
      chess.move(san);
    } catch {
      break;
    }
  }
}

/** Standard PGN for download. Works for computer and live tournament games. */
export function buildExportPgn(game: PgnGame) {
  const played = game.createdAt ? new Date(game.createdAt) : new Date();
  const date = `${played.getUTCFullYear()}.${String(played.getUTCMonth() + 1).padStart(2, "0")}.${String(played.getUTCDate()).padStart(2, "0")}`;
  const timeControl = game.timeControl
    ? `${Math.floor(game.timeControl.initial / 1000)}+${Math.floor(game.timeControl.increment / 1000)}`
    : "-";
  const chess = new Chess();
  playMoves(chess, game);
  chess.header(
    "Event",
    game.tournamentId ? "Vinirji Chess tournament" : "Vinirji Chess",
    "Site",
    "Vinirji Chess",
    "Date",
    date,
    "White",
    game.white?.name ?? "White",
    "Black",
    game.black?.name ?? "Black",
    "Result",
    resultToken(game.result),
    "TimeControl",
    timeControl,
  );
  return chess.pgn();
}

export function downloadPgn(text: string, filename: string) {
  const blob = new Blob([text.endsWith("\n") ? text : `${text}\n`], {
    type: "application/x-chess-pgn",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".pgn") ? filename : `${filename}.pgn`;
  link.click();
  URL.revokeObjectURL(url);
}

export function joinPgns(games: PgnGame[]) {
  return games
    .map((game) => buildExportPgn(game).trim())
    .filter(Boolean)
    .join("\n\n");
}
