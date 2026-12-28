import { HttpError } from "../httpError";
import { ALL_LESSONS } from "@/lib/lessons/curriculum";
import { DynamoService } from "../aws/dynamoService";
import { LessonRepository } from "../repository/LessonRepository";
import { PuzzleRepository } from "../repository/PuzzleRepository";
import { TeamRepository } from "../repository/TeamRepository";
import { TournamentRepository } from "../repository/TournamentRepository";
import { DynamoUserRepository } from "../repository/DynamoUserRepository";
import {
  TeamPlayRequestRepository,
  friendlyGameId,
} from "../repository/TeamPlayRequestRepository";
import type { UserProfile } from "../types/User";
import type {
  TeamDatabase,
  TeamDatabaseGame,
  TeamDatabaseMember,
  TeamDatabaseProfile,
} from "../types/TeamDatabase";

const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";
const users = new DynamoUserRepository();

export type DatabaseLoadOpts = {
  /** UI path: skip Firebase photo lookups, omit PGN/sans, slim member rows. */
  lite?: boolean;
  membersPage?: number;
  membersPageSize?: number;
  gamesPage?: number;
  gamesPageSize?: number;
  /** Include full tournament entry/pairing trees (slow). Default false for lite. */
  includeTournaments?: boolean;
};

export type TeamDatabasePage<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
};

export type TeamDatabaseLite = {
  exportedAt: string;
  lessonsTotal: number;
  team: TeamDatabase["team"];
  members: TeamDatabasePage<TeamDatabaseMember>;
  games: TeamDatabasePage<TeamDatabaseGame>;
  /** Counts only — full trees reserved for download / includeTournaments. */
  tournamentCount: number;
  tournaments?: TeamDatabase["tournaments"];
};

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i;
      i += 1;
      out[idx] = await fn(items[idx]);
    }
  }
  const n = Math.min(limit, items.length);
  if (n === 0) return [];
  await Promise.all(Array.from({ length: n }, () => worker()));
  return out;
}

function pageSlice<T>(items: T[], page: number, pageSize: number): TeamDatabasePage<T> {
  const size = Math.max(1, Math.min(pageSize, 100));
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / size) || 1);
  const p = Math.min(Math.max(1, page), pageCount);
  const start = (p - 1) * size;
  return {
    items: items.slice(start, start + size),
    page: p,
    pageSize: size,
    total,
    pageCount,
  };
}

/** Stored Dynamo photo only — no Firebase Auth round-trip (that was the main latency). */
function publicProfileFast(profile: UserProfile | null): TeamDatabaseProfile | null {
  if (!profile) return null;
  return {
    uid: profile.uid,
    username: profile.username,
    email: profile.email,
    name: profile.name,
    age: profile.age,
    gender: profile.gender,
    organisation: profile.organisation,
    coach: profile.coach,
    photoURL: profile.photoURL,
    role: profile.role,
    ratings: profile.ratings,
    puzzleRating: profile.puzzleRating,
    createdAt: profile.createdAt,
    lastActiveAt: profile.lastActiveAt,
    isBot: profile.isBot,
  };
}

export function compactGame(
  game: Record<string, unknown>,
  opts?: { includePgn?: boolean },
): TeamDatabaseGame {
  const moves = game.moves;
  const includePgn = opts?.includePgn !== false;
  const sans = includePgn && Array.isArray(moves)
    ? moves
        .map((m) => (m && typeof m === "object" && "san" in m ? String((m as { san: string }).san) : ""))
        .filter(Boolean)
    : undefined;

  const whiteObj =
    game.white && typeof game.white === "object"
      ? (game.white as { id?: unknown; name?: unknown })
      : null;
  const blackObj =
    game.black && typeof game.black === "object"
      ? (game.black as { id?: unknown; name?: unknown })
      : null;

  const whiteId =
    (typeof whiteObj?.id === "string" && whiteObj.id) ||
    (typeof game.whiteUserId === "string" && game.whiteUserId) ||
    (typeof game.userId === "string" && game.userId) ||
    "";
  const whiteName =
    (typeof whiteObj?.name === "string" && whiteObj.name) ||
    (typeof game.whiteUsername === "string" && game.whiteUsername) ||
    "White";

  const blackId =
    (typeof blackObj?.id === "string" && blackObj.id) ||
    (typeof game.blackUserId === "string" && game.blackUserId) ||
    (typeof game.opponentUserId === "string" && game.opponentUserId) ||
    "";
  const blackName =
    (typeof blackObj?.name === "string" && blackObj.name) ||
    (typeof game.blackUsername === "string" && game.blackUsername) ||
    "Black";

  return {
    gameId: String(game.gameId ?? ""),
    white: whiteId ? { id: whiteId, name: whiteName } : null,
    black: blackId ? { id: blackId, name: blackName } : null,
    result: (game.result as TeamDatabaseGame["result"]) ?? null,
    status: typeof game.status === "string" ? game.status : undefined,
    pgn: includePgn && typeof game.pgn === "string" ? game.pgn : undefined,
    fen: typeof game.fen === "string" ? game.fen : undefined,
    moves: Array.isArray(moves) ? moves.length : undefined,
    sans,
    timeControl: game.timeControl as TeamDatabaseGame["timeControl"],
    category: typeof game.category === "string" ? game.category : undefined,
    tournamentId: typeof game.tournamentId === "string" ? game.tournamentId : undefined,
    round: typeof game.round === "number" ? game.round : undefined,
    createdAt: typeof game.createdAt === "string" ? game.createdAt : undefined,
    whiteRating: typeof game.whiteRating === "number" ? game.whiteRating : undefined,
    blackRating: typeof game.blackRating === "number" ? game.blackRating : undefined,
    accuracy: typeof game.accuracy === "number" ? game.accuracy : undefined,
  };
}

export function isPlayedGame(game: TeamDatabaseGame): boolean {
  if (game.status === "waiting" && (!game.moves || game.moves === 0) && !game.result && !game.pgn) {
    return false;
  }
  return true;
}

async function collectTeamGameIds(teamId: string, tournamentIds: string[]) {
  const [playRequests, pairingLists] = await Promise.all([
    TeamPlayRequestRepository.listForTeam(teamId).catch(() => []),
    mapPool(tournamentIds, 8, (tournamentId) =>
      TournamentRepository.listPairings(tournamentId).catch(() => []),
    ),
  ]);

  const tournamentGameIds = pairingLists
    .flat()
    .map((p) => p.gameId)
    .filter((id): id is string => typeof id === "string" && id.length > 0);

  const challengeGameIds = playRequests
    .flatMap((r) => [r.gameId, friendlyGameId(teamId, r.requestId)])
    .filter((id): id is string => typeof id === "string" && id.length > 0);

  return [...new Set([...tournamentGameIds, ...challengeGameIds])];
}

export const TeamDatabaseService = {
  /** Full dump for JSON download (includes PGN). */
  async load(teamId: string): Promise<TeamDatabase> {
    const full = await this.loadPaged(teamId, {
      lite: false,
      includeTournaments: true,
      membersPage: 1,
      membersPageSize: 10_000,
      gamesPage: 1,
      gamesPageSize: 10_000,
    });
    return {
      exportedAt: full.exportedAt,
      lessonsTotal: full.lessonsTotal,
      team: full.team,
      members: full.members.items,
      games: full.games.items,
      tournaments: full.tournaments ?? [],
    };
  },

  /** Fast UI path with optional member/game paging. */
  async loadPaged(teamId: string, opts: DatabaseLoadOpts = {}): Promise<TeamDatabaseLite> {
    const lite = opts.lite !== false;
    const includeTournaments = opts.includeTournaments ?? !lite;
    const membersPageSize = opts.membersPageSize ?? (lite ? 24 : 10_000);
    const gamesPageSize = opts.gamesPageSize ?? (lite ? 12 : 10_000);
    const membersPage = opts.membersPage ?? 1;
    const gamesPage = opts.gamesPage ?? 1;

    const [team, members, tournaments] = await Promise.all([
      TeamRepository.get(teamId),
      TeamRepository.listMembers(teamId),
      TournamentRepository.listForTeam(teamId),
    ]);
    if (!team) throw new HttpError("Team not found.", 404);

    const teamGameIds = await collectTeamGameIds(
      teamId,
      tournaments.map((t) => t.tournamentId),
    );

    const rawGames = await DynamoService.getItems<Record<string, unknown>>(
      GAMES_TABLE,
      teamGameIds.map((gameId) => ({ gameId })),
    );
    const games = rawGames
      .map((row) => compactGame(row, { includePgn: !lite }))
      .filter(isPlayedGame)
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

    // Page members first so we only hydrate lesson/puzzle rows for the visible page.
    const memberPageMeta = pageSlice(members, membersPage, membersPageSize);

    const memberRows = await mapPool(memberPageMeta.items, lite ? 8 : 16, async (member) => {
      const [profile, lessons, puzzleRuns] = await Promise.all([
        users.getUserByUid(member.userId),
        LessonRepository.listForUser(member.userId).catch(() => []),
        PuzzleRepository.listRuns(member.userId).catch(() => []),
      ]);
      const memberGames = games.filter(
        (g) => g.white?.id === member.userId || g.black?.id === member.userId,
      );
      return {
        member,
        profile: publicProfileFast(profile),
        lessons,
        puzzleRuns,
        // Lite responses already omit PGN; keep only this member's games for counts/UI.
        games: memberGames,
      } satisfies TeamDatabaseMember;
    });

    let tournamentTrees: TeamDatabase["tournaments"] | undefined;
    if (includeTournaments) {
      tournamentTrees = await mapPool(tournaments, 8, async (tournament) => {
        const [entries, pairings] = await Promise.all([
          TournamentRepository.listEntries(tournament.tournamentId),
          TournamentRepository.listPairings(tournament.tournamentId),
        ]);
        return { tournament, entries, pairings };
      });
    }

    const gamesPaged = pageSlice(games, gamesPage, gamesPageSize);

    return {
      exportedAt: new Date().toISOString(),
      lessonsTotal: ALL_LESSONS.length,
      team,
      members: { ...memberPageMeta, items: memberRows },
      games: gamesPaged,
      tournamentCount: tournaments.length,
      tournaments: tournamentTrees,
    };
  },
};
