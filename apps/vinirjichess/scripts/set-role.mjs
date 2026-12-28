/**
 * Grant a role by username or email.
 * Run: node --env-file=.env.local scripts/set-role.mjs o210008@rguktong.ac.in admin
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const [who, role = "admin"] = process.argv.slice(2);

if (!who) {
  console.error("Usage: node --env-file=.env.local scripts/set-role.mjs <username-or-email> [role]");
  process.exit(1);
}

if (!["student", "coach", "admin"].includes(role)) {
  console.error(`Unknown role "${role}". Use student, coach or admin.`);
  process.exit(1);
}

const doc = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AWS_REGION || "us-east-1",
    ...(process.env.DDB_ENDPOINT && {
      endpoint: process.env.DDB_ENDPOINT,
      credentials: { accessKeyId: "local", secretAccessKey: "local" },
    }),
  }),
);

const usernamesTable = process.env.DDB_USERNAMES_TABLE || "Usernames";
const usersTable = process.env.DDB_USERS_TABLE || "Users";

async function findUser(key) {
  const normalised = key.trim().toLowerCase();
  if (normalised.includes("@")) {
    const scan = await doc.send(new ScanCommand({ TableName: usersTable }));
    return (scan.Items ?? []).find((u) => u.email?.toLowerCase() === normalised) ?? null;
  }
  const lookup = await doc.send(
    new GetCommand({ TableName: usernamesTable, Key: { username: normalised } }),
  );
  const uid = lookup.Item?.uid;
  if (!uid) return null;
  const user = await doc.send(new GetCommand({ TableName: usersTable, Key: { uid } }));
  return user.Item ?? null;
}

const user = await findUser(who);
if (!user?.uid) {
  console.error(`No account found for "${who}". They need to sign in once first.`);
  process.exit(1);
}

await doc.send(
  new UpdateCommand({
    TableName: usersTable,
    Key: { uid: user.uid },
    UpdateExpression: "SET #r = :r",
    ExpressionAttributeNames: { "#r": "role" },
    ExpressionAttributeValues: { ":r": role },
  }),
);

console.log(`✓ ${user.email || user.username} (${user.username}) is now ${role}`);
