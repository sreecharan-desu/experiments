/**
 * DynamoDB access for the WebSocket server.
 *
 * This mirrors a small slice of the Next.js server layer. It is deliberately
 * standalone so the socket process can run on its own host without bundling
 * the web app.
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { pairingAbandonMs } from "./connectionRules.mjs";

const USERS_TABLE = process.env.DDB_USERS_TABLE || "Users";
const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";
const PAIRINGS_TABLE = process.env.DDB_TOURNAMENT_PAIRINGS_TABLE || "TournamentPairings";
const ENTRIES_TABLE = process.env.DDB_TOURNAMENT_ENTRIES_TABLE || "TournamentEntries";
const TOURNAMENTS_TABLE = process.env.DDB_TOURNAMENTS_TABLE || "Tournaments";
const TEAM_MEMBERS_TABLE = process.env.DDB_TEAM_MEMBERS_TABLE || "TeamMembers";

const doc = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AWS_REGION || "ap-south-1",
    ...(process.env.DDB_ENDPOINT && {
      endpoint: process.env.DDB_ENDPOINT,
      credentials: { accessKeyId: "local", secretAccessKey: "local" },
    }),
  }),
  { marshallOptions: { removeUndefinedValues: true } },
);

export async function getUser(uid) {
  if (typeof uid !== "string" || !uid) return null;
  const res = await doc.send(new GetCommand({ TableName: USERS_TABLE, Key: { uid } }));
  return res.Item ?? null;
}

export async function getPairingByGameId(gameId) {
  const res = await doc.send(
    new QueryCommand({
      TableName: PAIRINGS_TABLE,
      IndexName: "GamePairingIndex",
      KeyConditionExpression: "gameId = :g",
      ExpressionAttributeValues: { ":g": gameId },
    }),
  );
  return res.Items?.[0] ?? null;
}

/**
 * Entering the tournament is the only gate; membership of the owning team was
 * already enforced when the player joined it.
 */
export async function isEntrant(tournamentId, userId) {
  const res = await doc.send(
    new GetCommand({ TableName: ENTRIES_TABLE, Key: { tournamentId, userId } }),
  );
  return res.Item?.status === "joined";
}

/** Profile plus tournament entry flags — bots may be marked on either row. */
export async function seatProfile(tournamentId, userId) {
  const user = await getUser(userId);
  const entryRes = await doc.send(
    new GetCommand({ TableName: ENTRIES_TABLE, Key: { tournamentId, userId } }),
  );
  const entry = entryRes.Item;
  return {
    isBot: Boolean(user?.isBot || entry?.isBot),
    ratings: user?.ratings,
    rating: entry?.rating,
  };
}

export async function getTournament(tournamentId) {
  const res = await doc.send(
    new GetCommand({ TableName: TOURNAMENTS_TABLE, Key: { tournamentId } }),
  );
  return res.Item ?? null;
}

/**
 * Live boards are private to the team that owns the tournament. Site admins
 * may watch any board; everyone else must be an approved member of that team.
 * A pending join request is not enough.
 */
export async function canWatch(uid, tournamentId) {
  const user = await getUser(uid);
  if ((user?.role ?? "student") === "admin") return true;

  const tournament = await getTournament(tournamentId);
  if (!tournament?.teamId) return false;

  const res = await doc.send(
    new GetCommand({
      TableName: TEAM_MEMBERS_TABLE,
      Key: { teamId: tournament.teamId, userId: uid },
    }),
  );
  const member = res.Item;
  if (!member) return false;
  if (member.role === "leader") return true;
  return member.status !== "pending";
}

export async function getGame(gameId) {
  const res = await doc.send(new GetCommand({ TableName: GAMES_TABLE, Key: { gameId } }));
  return res.Item ?? null;
}

/** Team friendly boards are seeded in Games with kind team_friendly. */
export async function getTeamFriendlyGame(gameId) {
  const game = await getGame(gameId);
  if (!game || game.kind !== "team_friendly") return null;
  return game;
}

export function canPlayTeamFriendly(uid, game) {
  if (!game || game.kind !== "team_friendly") return false;
  const white = game.whiteUserId ?? game.white?.id ?? "";
  const black = game.blackUserId ?? game.black?.id ?? "";
  return uid === white || uid === black;
}

async function isApprovedTeamMember(teamId, uid) {
  if (typeof teamId !== "string" || !teamId || typeof uid !== "string" || !uid) return false;
  const user = await getUser(uid);
  if ((user?.role ?? "student") === "admin") return true;
  const res = await doc.send(
    new GetCommand({
      TableName: TEAM_MEMBERS_TABLE,
      Key: { teamId, userId: uid },
    }),
  );
  const member = res.Item;
  if (!member) return false;
  if (member.role === "leader") return true;
  return member.status !== "pending";
}

export async function canWatchTeamFriendly(uid, teamId) {
  if (!teamId) return false;
  return isApprovedTeamMember(teamId, uid);
}

/** Any membership row (including pending join requests) or site admin. */
export async function canAccessTeamLobby(uid, teamId) {
  if (typeof uid !== "string" || !uid || typeof teamId !== "string" || !teamId) return false;
  const user = await getUser(uid);
  if ((user?.role ?? "student") === "admin") return true;
  const res = await doc.send(
    new GetCommand({
      TableName: TEAM_MEMBERS_TABLE,
      Key: { teamId, userId: uid },
    }),
  );
  return Boolean(res.Item);
}

/** Synthetic pairing so GameRoom can reuse tournament live logic. */
export function friendlyGameToPairing(game) {
  const whiteUserId = game.whiteUserId ?? game.white?.id ?? "";
  const blackUserId = game.blackUserId ?? game.black?.id ?? "";
  return {
    teamFriendly: true,
    teamId: game.teamId,
    playRequestId: game.playRequestId,
    gameId: game.gameId,
    whiteUserId,
    blackUserId,
    whiteUsername: game.whiteUsername ?? game.white?.name ?? "White",
    blackUsername: game.blackUsername ?? game.black?.name ?? "Black",
    tournamentId: `team_${game.teamId}`,
    round: 0,
    boardNumber: 1,
    timeControl: game.timeControl ?? { initial: 600_000, increment: 0 },
  };
}

/** True when a saved row belongs to the current pairing (not an old board reuse). */
export function savedGameMatchesPairing(game, pairing) {
  if (!game || !pairing) return false;
  const whiteUid = game.white?.id ?? game.whiteUserId ?? "";
  const blackUid = game.black?.id ?? game.blackUserId ?? "";
  return whiteUid === pairing.whiteUserId && blackUid === pairing.blackUserId;
}

export async function deleteGame(gameId) {
  if (!gameId) return;
  await doc.send(new DeleteCommand({ TableName: GAMES_TABLE, Key: { gameId } }));
}

/** Boards that still need to be played — used to sit engine seats. */
export async function listUnfinishedPairings() {
  const events = await listActiveTournaments();
  const items = [];
  for (const event of events) {
    const pairings = await queryAll({
      TableName: PAIRINGS_TABLE,
      IndexName: "TournamentPairingsIndex",
      KeyConditionExpression: "tournamentId = :t",
      ExpressionAttributeValues: { ":t": event.tournamentId },
    });
    for (const pairing of pairings) {
      if (!pairing.gameId || pairing.result || pairing.bye) continue;
      items.push(pairing);
    }
  }
  return items;
}

async function listActiveTournaments() {
  const items = [];
  let startKey;
  do {
    const res = await doc.send(
      new ScanCommand({
        TableName: TOURNAMENTS_TABLE,
        FilterExpression: "#s = :open OR #s = :live",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":open": "open", ":live": "in_progress" },
        ExclusiveStartKey: startKey,
      }),
    );
    items.push(...(res.Items ?? []));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}

async function queryAll({ TableName, IndexName, KeyConditionExpression, ExpressionAttributeValues }) {
  const items = [];
  let startKey;
  do {
    const res = await doc.send(
      new QueryCommand({
        TableName,
        IndexName,
        KeyConditionExpression,
        ExpressionAttributeValues,
        ExclusiveStartKey: startKey,
      }),
    );
    items.push(...(res.Items ?? []));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}

/**
 * Close boards nobody ever sat at so Swiss rounds can advance without a
 * browser open on the tournament page.
 */
export async function expireStalePairings() {
  const open = await listUnfinishedPairings();
  const now = Date.now();
  const remaining = [];
  let expired = 0;
  for (const pairing of open) {
    if (pairing.bye || pairing.result || pairing.startedAt || !pairing.pairedAt) {
      remaining.push(pairing);
      continue;
    }
    const tc = pairing.timeControl ?? { initial: 600_000, increment: 0 };
    if (now - new Date(pairing.pairedAt).getTime() < pairingAbandonMs(tc)) {
      remaining.push(pairing);
      continue;
    }
    const pairingId =
      pairing.pairingId ?? `${pairing.tournamentId}#${pairing.round}#${pairing.boardNumber}`;
    await setPairingResult(pairingId, "draw");
    expired += 1;
  }
  return { expired, open: remaining };
}

export async function saveGame(game) {
  await doc.send(new PutCommand({ TableName: GAMES_TABLE, Item: game }));
}

export async function setPairingResult(pairingId, result) {
  await doc.send(
    new UpdateCommand({
      TableName: PAIRINGS_TABLE,
      Key: { pairingId },
      UpdateExpression: "SET #r = :r",
      ExpressionAttributeNames: { "#r": "result" },
      ExpressionAttributeValues: { ":r": result },
    }),
  );
}

/** Marks that both players sat so the tournament layer will not abandon the board. */
export async function setPairingStarted(pairingId, startedAt) {
  await doc.send(
    new UpdateCommand({
      TableName: PAIRINGS_TABLE,
      Key: { pairingId },
      UpdateExpression: "SET startedAt = :t",
      ExpressionAttributeValues: { ":t": startedAt },
    }),
  );
}

export async function setUserRating(uid, category, rating) {
  await doc.send(
    new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { uid },
      UpdateExpression: "SET ratings.#c = :r",
      ExpressionAttributeNames: { "#c": category },
      ExpressionAttributeValues: { ":r": rating },
    }),
  );
}
