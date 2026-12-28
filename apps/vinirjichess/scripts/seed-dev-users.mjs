/**
 * Creates local test accounts so you can click through the app without
 * registering by hand. Development only — never run this against production.
 *
 * Run: node --env-file=.env.local scripts/seed-dev-users.mjs
 *
 * Creates three users, all with the password below:
 *   coach@vinirjichess.test  (admin, can create tournaments and approve entries)
 *   player1@vinirjichess.test
 *   player2@vinirjichess.test
 */
import admin from "firebase-admin";
import { readFileSync } from "fs";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const PASSWORD = "TestPass123!";

if (!process.env.DDB_ENDPOINT) {
  console.error(
    "Refusing to run: DDB_ENDPOINT is not set, which means this would write to real AWS.",
  );
  process.exit(1);
}

const serviceAccount = JSON.parse(
  readFileSync(
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./firebase-service-account.json",
    "utf8",
  ),
);

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

const doc = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AWS_REGION || "us-east-1",
    endpoint: process.env.DDB_ENDPOINT,
    credentials: { accessKeyId: "local", secretAccessKey: "local" },
  }),
);

const usersTable = process.env.DDB_USERS_TABLE || "Users";
const usernamesTable = process.env.DDB_USERNAMES_TABLE || "Usernames";

const SEEDS = [
  { email: "coach@vinirjichess.test", username: "coach", name: "Academy Coach", role: "admin", rating: 1600 },
  { email: "player1@vinirjichess.test", username: "player1", name: "Ravi Kumar", role: "student", rating: 1000 },
  { email: "player2@vinirjichess.test", username: "player2", name: "Anita Sharma", role: "student", rating: 950 },
];

for (const seed of SEEDS) {
  let user;
  try {
    user = await admin.auth().getUserByEmail(seed.email);
    await admin.auth().updateUser(user.uid, { password: PASSWORD });
  } catch {
    user = await admin.auth().createUser({
      email: seed.email,
      password: PASSWORD,
      displayName: seed.name,
      emailVerified: true,
    });
  }

  const profile = {
    uid: user.uid,
    username: seed.username,
    email: seed.email,
    name: seed.name,
    age: 16,
    gender: "prefer-not-to-say",
    organisation: "Vinirji Chess Academy",
    role: seed.role,
    ratings: {
      bullet: seed.rating,
      blitz: seed.rating,
      rapid: seed.rating,
      classical: seed.rating,
    },
    createdAt: new Date().toISOString(),
  };

  await doc.send(new PutCommand({ TableName: usersTable, Item: profile }));
  await doc.send(
    new PutCommand({
      TableName: usernamesTable,
      Item: { username: seed.username, uid: user.uid },
    }),
  );

  console.log(`✓ ${seed.email} (${seed.role}) — password ${PASSWORD}`);
}

console.log("\nDone. Sign in with any of the accounts above.");
