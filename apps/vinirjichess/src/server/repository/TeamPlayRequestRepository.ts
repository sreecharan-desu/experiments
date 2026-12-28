import { randomUUID } from "crypto";
import { ddbDoc } from "../aws/dynamoClient";
import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { DynamoService } from "../aws/dynamoService";
import type {
  TeamPlayRequest,
  TeamFriendlyGame,
} from "../types/TeamPlayRequest";

const REQUESTS_TABLE =
  process.env.DDB_TEAM_PLAY_REQUESTS_TABLE || "TeamPlayRequests";
const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";

export const TeamPlayRequestRepository = {
  async create(request: TeamPlayRequest) {
    await DynamoService.putItemIfNotExists(REQUESTS_TABLE, request, "requestId");
    return request;
  },

  async get(requestId: string) {
    return DynamoService.getItem<TeamPlayRequest>(REQUESTS_TABLE, { requestId });
  },

  async listForTeam(teamId: string) {
    return DynamoService.query<TeamPlayRequest>(
      REQUESTS_TABLE,
      "TeamRequestsIndex",
      "teamId = :t",
      { ":t": teamId },
    );
  },

  async save(request: TeamPlayRequest) {
    await DynamoService.putItem(REQUESTS_TABLE, request);
    return request;
  },

  /** Only one accept succeeds for open challenges. */
  async acceptPending(
    requestId: string,
    patch: Pick<TeamPlayRequest, "acceptedByUserId" | "acceptedByUsername" | "gameId">,
  ) {
    try {
      await ddbDoc.send(
        new UpdateCommand({
          TableName: REQUESTS_TABLE,
          Key: { requestId },
          UpdateExpression:
            "SET #s = :accepted, acceptedByUserId = :abu, acceptedByUsername = :abn, gameId = :gid",
          ConditionExpression: "#s = :pending",
          ExpressionAttributeNames: { "#s": "status" },
          ExpressionAttributeValues: {
            ":accepted": "accepted",
            ":pending": "pending",
            ":abu": patch.acceptedByUserId,
            ":abn": patch.acceptedByUsername,
            ":gid": patch.gameId,
          },
        }),
      );
      return true;
    } catch (err) {
      const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
      if (name === "ConditionalCheckFailedException") return false;
      throw err;
    }
  },
};

export const FriendlyGameRepository = {
  async createSeed(game: TeamFriendlyGame) {
    await DynamoService.putItemIfNotExists(GAMES_TABLE, game, "gameId");
    return game;
  },

  async get(gameId: string) {
    const row = await DynamoService.getItem<TeamFriendlyGame & Record<string, unknown>>(
      GAMES_TABLE,
      { gameId },
    );
    if (!row || row.kind !== "team_friendly") return null;
    return row;
  },
};

export function newRequestId() {
  return randomUUID();
}

export function friendlyGameId(teamId: string, requestId: string) {
  return `team_${teamId}_${requestId}`;
}
