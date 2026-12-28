/**
 * Create DynamoDB tables.
 *
 *   Local:  npm run db:tables
 *   AWS:    npm run db:aws-tables   (CREATE_AWS_TABLES=1, region ap-south-1)
 */
import {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand,
  UpdateTableCommand,
} from "@aws-sdk/client-dynamodb";

const useAws = process.env.CREATE_AWS_TABLES === "1";
const region = useAws
  ? process.env.LIGHTSAIL_REGION || process.env.PROD_AWS_REGION || "ap-south-1"
  : process.env.AWS_REGION || "us-east-1";
const endpoint = useAws ? undefined : process.env.DDB_ENDPOINT || "http://localhost:7777";

const client = new DynamoDBClient({
  region,
  ...(endpoint
    ? {
        endpoint,
        credentials: { accessKeyId: "local", secretAccessKey: "local" },
      }
    : {}),
});

console.log(
  useAws
    ? `Creating/updating DynamoDB tables in AWS ${region}`
    : `Creating/updating DynamoDB Local tables at ${endpoint}`,
);

async function ensureTable(name, params) {
  try {
    await client.send(new DescribeTableCommand({ TableName: name }));
    console.log(`✓ ${name} already exists`);
  } catch {
    await client.send(new CreateTableCommand({ TableName: name, ...params }));
    console.log(`✓ Created ${name}`);
  }
}

/**
 * Adds an index to a table that already exists, so a table created before the
 * index was introduced is upgraded in place instead of needing a rebuild.
 */
async function ensureIndex(name, indexName, attributeDefinitions, keySchema) {
  const { Table } = await client.send(new DescribeTableCommand({ TableName: name }));
  const present = (Table.GlobalSecondaryIndexes ?? []).some(
    (i) => i.IndexName === indexName,
  );
  if (present) {
    console.log(`✓ ${name}.${indexName} already exists`);
    return;
  }

  await client.send(
    new UpdateTableCommand({
      TableName: name,
      AttributeDefinitions: attributeDefinitions,
      GlobalSecondaryIndexUpdates: [
        {
          Create: { IndexName: indexName, KeySchema: keySchema, Projection: { ProjectionType: "ALL" } },
        },
      ],
    }),
  );
  console.log(`✓ Added ${name}.${indexName}`);
}

await ensureTable(process.env.DDB_USERS_TABLE || "Users", {
  AttributeDefinitions: [{ AttributeName: "uid", AttributeType: "S" }],
  KeySchema: [{ AttributeName: "uid", KeyType: "HASH" }],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_USERNAMES_TABLE || "Usernames", {
  AttributeDefinitions: [{ AttributeName: "username", AttributeType: "S" }],
  KeySchema: [{ AttributeName: "username", KeyType: "HASH" }],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_GAMES_TABLE || "Games", {
  AttributeDefinitions: [
    { AttributeName: "gameId", AttributeType: "S" },
    { AttributeName: "userId", AttributeType: "S" },
  ],
  KeySchema: [{ AttributeName: "gameId", KeyType: "HASH" }],
  GlobalSecondaryIndexes: [
    {
      IndexName: "UserGamesIndex",
      KeySchema: [{ AttributeName: "userId", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_TEAMS_TABLE || "Teams", {
  AttributeDefinitions: [
    { AttributeName: "teamId", AttributeType: "S" },
    { AttributeName: "inviteCode", AttributeType: "S" },
  ],
  KeySchema: [{ AttributeName: "teamId", KeyType: "HASH" }],
  GlobalSecondaryIndexes: [
    {
      IndexName: "InviteCodeIndex",
      KeySchema: [{ AttributeName: "inviteCode", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_TEAM_MEMBERS_TABLE || "TeamMembers", {
  AttributeDefinitions: [
    { AttributeName: "teamId", AttributeType: "S" },
    { AttributeName: "userId", AttributeType: "S" },
  ],
  KeySchema: [
    { AttributeName: "teamId", KeyType: "HASH" },
    { AttributeName: "userId", KeyType: "RANGE" },
  ],
  GlobalSecondaryIndexes: [
    {
      IndexName: "UserTeamsIndex",
      KeySchema: [{ AttributeName: "userId", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

const tournamentsTable = process.env.DDB_TOURNAMENTS_TABLE || "Tournaments";

await ensureTable(tournamentsTable, {
  AttributeDefinitions: [
    { AttributeName: "tournamentId", AttributeType: "S" },
    { AttributeName: "teamId", AttributeType: "S" },
  ],
  KeySchema: [{ AttributeName: "tournamentId", KeyType: "HASH" }],
  GlobalSecondaryIndexes: [
    {
      IndexName: "TeamTournamentsIndex",
      KeySchema: [{ AttributeName: "teamId", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

// Upgrades a Tournaments table created before tournaments belonged to a team.
await ensureIndex(
  tournamentsTable,
  "TeamTournamentsIndex",
  [
    { AttributeName: "tournamentId", AttributeType: "S" },
    { AttributeName: "teamId", AttributeType: "S" },
  ],
  [{ AttributeName: "teamId", KeyType: "HASH" }],
);

await ensureTable(process.env.DDB_TOURNAMENT_ENTRIES_TABLE || "TournamentEntries", {
  AttributeDefinitions: [
    { AttributeName: "tournamentId", AttributeType: "S" },
    { AttributeName: "userId", AttributeType: "S" },
  ],
  KeySchema: [
    { AttributeName: "tournamentId", KeyType: "HASH" },
    { AttributeName: "userId", KeyType: "RANGE" },
  ],
  GlobalSecondaryIndexes: [
    {
      IndexName: "UserEntriesIndex",
      KeySchema: [{ AttributeName: "userId", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

const pairingsTable = process.env.DDB_TOURNAMENT_PAIRINGS_TABLE || "TournamentPairings";

await ensureTable(pairingsTable, {
  AttributeDefinitions: [
    { AttributeName: "pairingId", AttributeType: "S" },
    { AttributeName: "tournamentId", AttributeType: "S" },
    { AttributeName: "gameId", AttributeType: "S" },
  ],
  KeySchema: [{ AttributeName: "pairingId", KeyType: "HASH" }],
  GlobalSecondaryIndexes: [
    {
      IndexName: "TournamentPairingsIndex",
      KeySchema: [{ AttributeName: "tournamentId", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
    {
      // The live server resolves a room from its game id on every join.
      IndexName: "GamePairingIndex",
      KeySchema: [{ AttributeName: "gameId", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

for (const [indexName, key] of [
  ["TournamentPairingsIndex", "tournamentId"],
  ["GamePairingIndex", "gameId"],
]) {
  await ensureIndex(
    pairingsTable,
    indexName,
    [
      { AttributeName: "pairingId", AttributeType: "S" },
      { AttributeName: key, AttributeType: "S" },
    ],
    [{ AttributeName: key, KeyType: "HASH" }],
  );
}

await ensureTable(process.env.DDB_LESSONS_TABLE || "LessonProgress", {
  AttributeDefinitions: [
    { AttributeName: "userId", AttributeType: "S" },
    { AttributeName: "lessonId", AttributeType: "S" },
  ],
  KeySchema: [
    { AttributeName: "userId", KeyType: "HASH" },
    { AttributeName: "lessonId", KeyType: "RANGE" },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_PUZZLES_TABLE || "Puzzles", {
  AttributeDefinitions: [
    { AttributeName: "puzzleId", AttributeType: "S" },
    { AttributeName: "ratingBand", AttributeType: "N" },
    { AttributeName: "rating", AttributeType: "N" },
  ],
  KeySchema: [{ AttributeName: "puzzleId", KeyType: "HASH" }],
  GlobalSecondaryIndexes: [
    {
      IndexName: "RatingBandIndex",
      KeySchema: [
        { AttributeName: "ratingBand", KeyType: "HASH" },
        { AttributeName: "rating", KeyType: "RANGE" },
      ],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_PUZZLE_RUNS_TABLE || "PuzzleRuns", {
  AttributeDefinitions: [
    { AttributeName: "userId", AttributeType: "S" },
    { AttributeName: "runId", AttributeType: "S" },
  ],
  KeySchema: [
    { AttributeName: "userId", KeyType: "HASH" },
    { AttributeName: "runId", KeyType: "RANGE" },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_PUSH_SUBSCRIPTIONS_TABLE || "PushSubscriptions", {
  AttributeDefinitions: [
    { AttributeName: "userId", AttributeType: "S" },
    { AttributeName: "endpointId", AttributeType: "S" },
  ],
  KeySchema: [
    { AttributeName: "userId", KeyType: "HASH" },
    { AttributeName: "endpointId", KeyType: "RANGE" },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_PUSH_DISPATCHES_TABLE || "PushDispatches", {
  AttributeDefinitions: [{ AttributeName: "dispatchId", AttributeType: "S" }],
  KeySchema: [{ AttributeName: "dispatchId", KeyType: "HASH" }],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_TEAM_PLAY_REQUESTS_TABLE || "TeamPlayRequests", {
  AttributeDefinitions: [
    { AttributeName: "requestId", AttributeType: "S" },
    { AttributeName: "teamId", AttributeType: "S" },
  ],
  KeySchema: [{ AttributeName: "requestId", KeyType: "HASH" }],
  GlobalSecondaryIndexes: [
    {
      IndexName: "TeamRequestsIndex",
      KeySchema: [{ AttributeName: "teamId", KeyType: "HASH" }],
      Projection: { ProjectionType: "ALL" },
    },
  ],
  BillingMode: "PAY_PER_REQUEST",
});

await ensureTable(process.env.DDB_FEEDBACK_TABLE || "FeedbackReports", {
  AttributeDefinitions: [{ AttributeName: "reportId", AttributeType: "S" }],
  KeySchema: [{ AttributeName: "reportId", KeyType: "HASH" }],
  BillingMode: "PAY_PER_REQUEST",
});

console.log("Done.");
