#!/usr/bin/env node
/**
 * Seed Firebase Auth + DynamoDB profiles for production API E2E tests.
 *
 *   E2E_PASSWORD=... ALLOW_PROD_E2E_SEED=1 npm run e2e:prod:seed
 *
 * After E2E: ALLOW_PROD_E2E_CLEANUP=1 npm run e2e:prod:cleanup
 *
 * Refuses to run against DynamoDB Local (DDB_ENDPOINT set).
 */
import admin from "firebase-admin";
import { writeFileSync } from "node:fs";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import {
  CHECKPOINT,
  CREDENTIALS_PATH,
  SEED_USERS,
  configureProdTarget,
  loadServiceAccount,
} from "./lib/e2e-prod-shared.mjs";

configureProdTarget();

if (process.env.E2E_TARGET !== "prod" && process.env.DDB_ENDPOINT) {
  console.error("Refusing to run: DDB_ENDPOINT is set (local Dynamo).");
  console.error("Use E2E_TARGET=prod to seed production.");
  process.exit(1);
}

if (process.env.ALLOW_PROD_E2E_SEED !== "1") {
  console.error("Set ALLOW_PROD_E2E_SEED=1 to write E2E users to production.");
  process.exit(1);
}

if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
  console.error("AWS credentials are required for production DynamoDB.");
  process.exit(1);
}

const PASSWORD = process.env.E2E_PASSWORD;
if (!PASSWORD) {
  console.error("E2E_PASSWORD is not set (password for the seeded E2E users).");
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(loadServiceAccount()) });

const doc = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AWS_REGION || "ap-south-1",
  }),
);

const usersTable = process.env.DDB_USERS_TABLE || "Users";
const usernamesTable = process.env.DDB_USERNAMES_TABLE || "Usernames";

const seeded = [];

for (const seed of SEED_USERS) {
  let user;
  try {
    user = await admin.auth().getUserByEmail(seed.email);
    await admin.auth().updateUser(user.uid, {
      password: PASSWORD,
      displayName: seed.name,
      emailVerified: true,
    });
    console.log(`↻ updated Firebase user ${seed.email}`);
  } catch {
    user = await admin.auth().createUser({
      email: seed.email,
      password: PASSWORD,
      displayName: seed.name,
      emailVerified: true,
    });
    console.log(`✓ created Firebase user ${seed.email}`);
  }

  const profile = {
    uid: user.uid,
    username: seed.username,
    email: seed.email,
    name: seed.name,
    age: 16,
    gender: "prefer-not-to-say",
    organisation: "Vinirji Chess E2E",
    role: seed.role,
    ratings: { bullet: 1200, blitz: 1200, rapid: 1200, classical: 1200 },
    puzzleRating: 1200,
    createdAt: new Date().toISOString(),
  };

  await doc.send(new PutCommand({ TableName: usersTable, Item: profile }));
  await doc.send(
    new PutCommand({
      TableName: usernamesTable,
      Item: { username: seed.username, uid: user.uid },
    }),
  );

  seeded.push({
    key: seed.key,
    email: seed.email,
    username: seed.username,
    uid: user.uid,
    role: seed.role,
    password: PASSWORD,
  });
  console.log(`✓ Dynamo profile ${seed.username} (${seed.role})`);
}

const payload = {
  checkpoint: CHECKPOINT,
  seededAt: new Date().toISOString(),
  password: PASSWORD,
  users: seeded,
};

writeFileSync(CREDENTIALS_PATH, JSON.stringify(payload, null, 2));
console.log(`\nCredentials written to ${CREDENTIALS_PATH}`);
console.log("Run: npm run e2e:prod");
