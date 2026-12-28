#!/usr/bin/env node
/**
 * Remove production data created by E2E runs. Keeps the four seeded test accounts.
 *
 *   ALLOW_PROD_E2E_CLEANUP=1 npm run e2e:prod:cleanup
 */
import { existsSync, unlinkSync } from "node:fs";
import admin from "firebase-admin";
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
import {
  CHECKPOINT,
  CREDENTIALS_PATH,
  SEED_USERS,
  configureProdTarget,
  loadServiceAccount,
} from "./lib/e2e-prod-shared.mjs";
import { verifyPuzzleSolution } from "./lib/e2e-solvers.mjs";

configureProdTarget();

if (process.env.E2E_TARGET !== "prod" && process.env.DDB_ENDPOINT) {
  console.error("Refusing to run: DDB_ENDPOINT is set (local Dynamo).");
  process.exit(1);
}

if (process.env.ALLOW_PROD_E2E_CLEANUP !== "1") {
  console.error("Set ALLOW_PROD_E2E_CLEANUP=1 to remove E2E artifacts from production.");
  process.exit(1);
}

const TABLES = {
  users: process.env.DDB_USERS_TABLE || "Users",
  teams: process.env.DDB_TEAMS_TABLE || "Teams",
  members: process.env.DDB_TEAM_MEMBERS_TABLE || "TeamMembers",
  tournaments: process.env.DDB_TOURNAMENTS_TABLE || "Tournaments",
  entries: process.env.DDB_TOURNAMENT_ENTRIES_TABLE || "TournamentEntries",
  pairings: process.env.DDB_TOURNAMENT_PAIRINGS_TABLE || "TournamentPairings",
  games: process.env.DDB_GAMES_TABLE || "Games",
  lessons: process.env.DDB_LESSONS_TABLE || "LessonProgress",
  puzzles: process.env.DDB_PUZZLES_TABLE || "Puzzles",
  runs: process.env.DDB_PUZZLE_RUNS_TABLE || "PuzzleRuns",
};

const TEAM_NAME_PREFIX = `E2E ${CHECKPOINT} Team`;
const KNOWN_BAD_PUZZLES = [
  "lichess-XBEQW",
  "gen-90962964-14d3-46b3-9c09-2da5d4e1901e",
  "gen-7a755ba9-0ff4-40de-9d85-5e2ad5f8ab8e",
];

admin.initializeApp({ credential: admin.credential.cert(loadServiceAccount()) });

const doc = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: process.env.AWS_REGION || "ap-south-1" }),
);

const stats = {
  teams: 0,
  tournaments: 0,
  members: 0,
  entries: 0,
  pairings: 0,
  games: 0,
  runs: 0,
  lessons: 0,
  puzzles: 0,
  profiles: 0,
};

async function queryAll(params) {
  const items = [];
  let startKey;
  do {
    const res = await doc.send(new QueryCommand({ ...params, ExclusiveStartKey: startKey }));
    items.push(...(res.Items ?? []));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}

async function scanAll(params) {
  const items = [];
  let startKey;
  do {
    const res = await doc.send(new ScanCommand({ ...params, ExclusiveStartKey: startKey }));
    items.push(...(res.Items ?? []));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}

async function resolveE2EUsers() {
  const users = [];
  for (const seed of SEED_USERS) {
    const fb = await admin.auth().getUserByEmail(seed.email);
    users.push({ ...seed, uid: fb.uid });
  }
  return users;
}

async function deleteTournament(tournamentId) {
  const pairings = await queryAll({
    TableName: TABLES.pairings,
    IndexName: "TournamentPairingsIndex",
    KeyConditionExpression: "tournamentId = :t",
    ExpressionAttributeValues: { ":t": tournamentId },
  });
  for (const p of pairings) {
    await doc.send(new DeleteCommand({ TableName: TABLES.pairings, Key: { pairingId: p.pairingId } }));
    stats.pairings += 1;
    if (p.gameId) {
      await doc.send(new DeleteCommand({ TableName: TABLES.games, Key: { gameId: p.gameId } }));
      stats.games += 1;
    }
  }

  const entries = await queryAll({
    TableName: TABLES.entries,
    KeyConditionExpression: "tournamentId = :t",
    ExpressionAttributeValues: { ":t": tournamentId },
  });
  for (const e of entries) {
    await doc.send(
      new DeleteCommand({
        TableName: TABLES.entries,
        Key: { tournamentId: e.tournamentId, userId: e.userId },
      }),
    );
    stats.entries += 1;
  }

  await doc.send(new DeleteCommand({ TableName: TABLES.tournaments, Key: { tournamentId } }));
  stats.tournaments += 1;
}

async function deleteTeam(teamId) {
  const members = await queryAll({
    TableName: TABLES.members,
    KeyConditionExpression: "teamId = :t",
    ExpressionAttributeValues: { ":t": teamId },
  });
  for (const m of members) {
    await doc.send(
      new DeleteCommand({ TableName: TABLES.members, Key: { teamId, userId: m.userId } }),
    );
    stats.members += 1;
  }

  const tournaments = await queryAll({
    TableName: TABLES.tournaments,
    IndexName: "TeamTournamentsIndex",
    KeyConditionExpression: "teamId = :t",
    ExpressionAttributeValues: { ":t": teamId },
  });
  for (const t of tournaments) {
    await deleteTournament(t.tournamentId);
  }

  await doc.send(new DeleteCommand({ TableName: TABLES.teams, Key: { teamId } }));
  stats.teams += 1;
}

async function cleanupE2ETeams() {
  const teams = await scanAll({
    TableName: TABLES.teams,
    FilterExpression: "begins_with(#n, :prefix)",
    ExpressionAttributeNames: { "#n": "name" },
    ExpressionAttributeValues: { ":prefix": TEAM_NAME_PREFIX },
  });
  for (const team of teams) {
    console.log(`  remove team ${team.teamId} (${team.name})`);
    await deleteTeam(team.teamId);
  }
}

async function cleanupUserActivity(uid, username) {
  const runs = await queryAll({
    TableName: TABLES.runs,
    KeyConditionExpression: "userId = :u",
    ExpressionAttributeValues: { ":u": uid },
  });
  for (const run of runs) {
    await doc.send(
      new DeleteCommand({ TableName: TABLES.runs, Key: { userId: run.userId, runId: run.runId } }),
    );
    stats.runs += 1;
  }

  const lessons = await queryAll({
    TableName: TABLES.lessons,
    KeyConditionExpression: "userId = :u",
    ExpressionAttributeValues: { ":u": uid },
  });
  for (const row of lessons) {
    await doc.send(
      new DeleteCommand({
        TableName: TABLES.lessons,
        Key: { userId: row.userId, lessonId: row.lessonId },
      }),
    );
    stats.lessons += 1;
  }

  const games = await queryAll({
    TableName: TABLES.games,
    IndexName: "UserGamesIndex",
    KeyConditionExpression: "userId = :u",
    ExpressionAttributeValues: { ":u": uid },
  });
  for (const game of games) {
    await doc.send(new DeleteCommand({ TableName: TABLES.games, Key: { gameId: game.gameId } }));
    stats.games += 1;
  }

  const memberships = await queryAll({
    TableName: TABLES.members,
    IndexName: "UserTeamsIndex",
    KeyConditionExpression: "userId = :u",
    ExpressionAttributeValues: { ":u": uid },
  });
  for (const m of memberships) {
    await doc.send(
      new DeleteCommand({ TableName: TABLES.members, Key: { teamId: m.teamId, userId: m.userId } }),
    );
    stats.members += 1;
  }

  await doc.send(
    new UpdateCommand({
      TableName: TABLES.users,
      Key: { uid },
      UpdateExpression:
        "SET puzzleRating = :pr, ratings = :rt, organisation = :org REMOVE photoURL",
      ExpressionAttributeValues: {
        ":pr": 1200,
        ":rt": { bullet: 1200, blitz: 1200, rapid: 1200, classical: 1200 },
        ":org": "Vinirji Chess E2E",
      },
    }),
  );
  stats.profiles += 1;
  console.log(`  reset activity for ${username}`);
}

async function cleanupLeaderboards(e2eUids) {
  for (const mode of ["rush", "storm", "jet"]) {
    const key = { userId: `__lb__${mode}`, runId: "summary" };
    const res = await doc.send(new GetCommand({ TableName: TABLES.runs, Key: key }));
    const row = res.Item;
    if (!row?.entries?.length) continue;
    const entries = row.entries.filter((e) => !e2eUids.has(e.userId));
    if (entries.length === row.entries.length) continue;
    await doc.send(
      new PutCommand({
        TableName: TABLES.runs,
        Item: { ...key, entries },
      }),
    );
    console.log(`  trimmed ${mode} leaderboard (${row.entries.length - entries.length} e2e rows)`);
  }
}

async function cleanupBadPuzzles() {
  const toDelete = new Set(KNOWN_BAD_PUZZLES);
  const generated = await scanAll({
    TableName: TABLES.puzzles,
    FilterExpression: "begins_with(puzzleId, :g)",
    ExpressionAttributeValues: { ":g": "gen-" },
  });
  for (const puzzle of generated) {
    if (!verifyPuzzleSolution(puzzle).ok) toDelete.add(puzzle.puzzleId);
  }

  for (const puzzleId of toDelete) {
    await doc.send(new DeleteCommand({ TableName: TABLES.puzzles, Key: { puzzleId } }));
    stats.puzzles += 1;
    console.log(`  removed puzzle ${puzzleId}`);
  }
}

console.log(`\nE2E prod cleanup (checkpoint: ${CHECKPOINT})\n`);

const e2eUsers = await resolveE2EUsers();
const e2eUids = new Set(e2eUsers.map((u) => u.uid));

console.log("Teams & tournaments");
await cleanupE2ETeams();

console.log("\nUser activity");
for (const user of e2eUsers) {
  await cleanupUserActivity(user.uid, user.username);
}

console.log("\nLeaderboards");
await cleanupLeaderboards(e2eUids);

console.log("\nInvalid puzzles");
await cleanupBadPuzzles();

if (existsSync(CREDENTIALS_PATH)) {
  unlinkSync(CREDENTIALS_PATH);
  console.log(`\nRemoved local ${CREDENTIALS_PATH}`);
}

console.log("\nDone.", stats);
console.log("Seeded test accounts kept. Re-seed creds: ALLOW_PROD_E2E_SEED=1 npm run e2e:prod:seed");
