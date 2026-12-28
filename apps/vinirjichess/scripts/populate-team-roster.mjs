/**
 * Creates real Firebase accounts, registers them through UserService (the
 * same path as POST /api/register), then joins o210008's team through
 * TeamService.joinByInviteCode with approved membership (seed scripts skip the
 * coach approval gate that POST /api/teams/join uses).
 *
 * Local Dynamo only.
 *
 *   node --env-file=.env.local --import ./tests/register.mjs scripts/populate-team-roster.mjs
 */
import { readFileSync } from "fs";
import admin from "firebase-admin";
import { UserService } from "../src/server/services/UserService.ts";
import { DynamoUserRepository } from "../src/server/repository/DynamoUserRepository.ts";
import { TeamService } from "../src/server/services/TeamService.ts";
import { TeamRepository } from "../src/server/repository/TeamRepository.ts";

const PASSWORD = "RosterPass123!";
const LEADER_EMAIL = "o210008@rguktong.ac.in";
const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();

if (!process.env.DDB_ENDPOINT) {
  console.error(
    "Refusing to run: DDB_ENDPOINT is not set, which means this would write to real AWS.",
  );
  process.exit(1);
}

if (!API_KEY) {
  console.error("NEXT_PUBLIC_FIREBASE_API_KEY is missing from the environment.");
  process.exit(1);
}

const serviceAccount = JSON.parse(
  readFileSync(
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./firebase-service-account.json",
    "utf8",
  ),
);

if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}

const userService = new UserService(new DynamoUserRepository());

const PLAYERS = [
  { name: "Arjun Mehta", email: "arjun.mehta@vinirjichess.test", age: 14, rating: 1240 },
  { name: "Diya Sharma", email: "diya.sharma@vinirjichess.test", age: 13, rating: 1180 },
  { name: "Kabir Nair", email: "kabir.nair@vinirjichess.test", age: 15, rating: 1310 },
  { name: "Ananya Reddy", email: "ananya.reddy@vinirjichess.test", age: 12, rating: 980 },
  { name: "Rohan Iyer", email: "rohan.iyer@vinirjichess.test", age: 16, rating: 1410 },
  { name: "Meera Joshi", email: "meera.joshi@vinirjichess.test", age: 14, rating: 1120 },
  { name: "Vikram Rao", email: "vikram.rao@vinirjichess.test", age: 15, rating: 1275 },
  { name: "Sana Patel", email: "sana.patel@vinirjichess.test", age: 13, rating: 1050 },
  { name: "Aditya Krishnan", email: "aditya.krishnan@vinirjichess.test", age: 16, rating: 1360 },
  { name: "Ishita Gupta", email: "ishita.gupta@vinirjichess.test", age: 12, rating: 920 },
  { name: "Neil Fernandes", email: "neil.fernandes@vinirjichess.test", age: 15, rating: 1195 },
  { name: "Priya Menon", email: "priya.menon@vinirjichess.test", age: 14, rating: 1288 },
  { name: "Harsh Vardhan", email: "harsh.vardhan@vinirjichess.test", age: 16, rating: 1440 },
  { name: "Kavya Pillai", email: "kavya.pillai@vinirjichess.test", age: 13, rating: 1015 },
  { name: "Yash Banerjee", email: "yash.banerjee@vinirjichess.test", age: 15, rating: 1220 },
  { name: "Tanvi Shah", email: "tanvi.shah@vinirjichess.test", age: 14, rating: 1090 },
];

function avatarFor(name) {
  const seed = encodeURIComponent(name.replace(/\s+/g, ""));
  return `https://api.dicebear.com/9.x/initials/svg?seed=${seed}&backgroundColor=171717&textColor=d9d10b`;
}

async function ensureAuthUser(email, name) {
  try {
    const existing = await admin.auth().getUserByEmail(email);
    await admin.auth().updateUser(existing.uid, {
      password: PASSWORD,
      displayName: name,
      emailVerified: true,
    });
    return existing;
  } catch (err) {
    if (err?.code !== "auth/user-not-found") throw err;
    return admin.auth().createUser({
      email,
      password: PASSWORD,
      displayName: name,
      emailVerified: true,
    });
  }
}

async function idTokenFor(email) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
    },
  );
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error?.message || `Sign-in failed for ${email}`);
  }
  return body.idToken;
}

const leader = await userService.findByEmail(LEADER_EMAIL);
if (!leader) {
  console.error(`${LEADER_EMAIL} has no profile yet. Sign in once, then rerun.`);
  process.exit(1);
}

const memberships = await TeamRepository.listTeamsForUser(leader.uid);
const teams = await TeamRepository.getMany(memberships.map((m) => m.teamId));
const team = teams.find((t) => t.leaderId === leader.uid) ?? teams[0];
if (!team) {
  console.error(`${LEADER_EMAIL} has not created a team yet.`);
  process.exit(1);
}

console.log(`Joining ${PLAYERS.length} players to "${team.name}" (${team.inviteCode})`);

for (const player of PLAYERS) {
  const authUser = await ensureAuthUser(player.email, player.name);
  const idToken = await idTokenFor(player.email);
  const decoded = await admin.auth().verifyIdToken(idToken);
  if (!decoded.email_verified) {
    throw new Error(`${player.email} token is not email-verified.`);
  }

  await userService.register(decoded.uid, player.email, {
    name: player.name,
    age: player.age,
    gender: "prefer-not-to-say",
    organisation: "Vinirji Chess Academy",
    photoURL: avatarFor(player.name),
  });

  const profile = await userService.getUser(decoded.uid);
  if (!profile) throw new Error(`Profile missing after register for ${player.email}`);

  await TeamService.joinByInviteCode(profile, team.inviteCode, { approved: true });

  await userService.updateUser({
    ...profile,
    photoURL: profile.photoURL || avatarFor(player.name),
    ratings: {
      bullet: Math.max(800, player.rating - 40),
      blitz: Math.max(800, player.rating - 20),
      rapid: player.rating,
      classical: player.rating + 15,
    },
  });

  console.log(`✓ ${player.name}  <${player.email}>  rapid ${player.rating}`);
}

const roster = await TeamService.listMembersPublic(team.teamId);
console.log(`\n${team.name} now has ${roster.length} members.`);
console.log(`Password for every new account: ${PASSWORD}`);
