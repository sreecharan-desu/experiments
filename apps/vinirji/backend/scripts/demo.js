#!/usr/bin/env node
/**
 * VINISPORT team demo — wipes DB, seeds 32 players, builds league groups + schedule.
 *
 * Usage:
 *   cd backend && node scripts/demo.js
 *
 * Requires:
 *   - backend/.env with MONGODB_URI
 *   - optional: API running on PORT (default 5001) for live HTTP checks
 */

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const League = require("../models/League");
const { syncLeagueStructure } = require("../services/leagueScheduler");

const API_URL = `http://localhost:${process.env.PORT || 5001}`;
const LEAGUE_NAME = "Vinirji Open";
const PLAYER_COUNT = 32;

const step = (title) => console.log(`\n> ${title}`);

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function wipeDatabase() {
  step("Wiping database (users + leagues)");
  const userResult = await User.deleteMany({});
  const leagueResult = await League.deleteMany({});
  console.log(`   removed ${userResult.deletedCount} users, ${leagueResult.deletedCount} leagues`);
}

async function seedPlayers() {
  step(`Creating ${PLAYER_COUNT} demo players (bdp01–bdp32@gmail.com)`);

  for (let i = 1; i <= PLAYER_COUNT; i += 1) {
    const num = String(i).padStart(2, "0");
    await User.create({
      firstName: "BDP",
      lastName: `Player ${num}`,
      email: `bdp${num}@gmail.com`,
      password: `bdp${num}@123`,
      rating: 1100 + i * 12 + (i % 5) * 7,
    });
    process.stdout.write(i % 8 === 0 ? `${i} ` : ".");
  }

  console.log("\n   passwords: bdp01@123 … bdp32@123");
}

async function buildLeague() {
  step("Creating doubles league and joining all players");

  const users = await User.find({ email: /^bdp\d{2}@gmail\.com$/ }).sort({ email: 1 });
  const creator = users[0];

  const league = await League.create({
    leagueName: LEAGUE_NAME,
    sport: "badminton",
    type: "doubles",
    registrationStartDate: new Date("2026-08-01"),
    registrationEndDate: new Date("2026-08-20"),
    tournamentStartDate: new Date("2026-08-25"),
    tournamentEndDate: new Date("2026-08-30"),
    entryFee: "free",
    createdByUserId: creator._id,
    createdByUsername: `${creator.firstName} ${creator.lastName}`,
    createdByEmail: creator.email,
    joinedUsers: users.map((user) => ({
      userId: user._id,
      username: `${user.firstName} ${user.lastName}`,
      email: user.email,
    })),
  });

  await syncLeagueStructure(league, User);
  await league.save();

  return league;
}

function printSummary(league) {
  step("League structure");

  console.log(`   League: ${league.leagueName} (${league._id})`);
  console.log(`   Status: ${league.status}`);
  console.log(`   Players: ${league.structureMeta.participantCount}/${league.maxParticipants}`);
  console.log(`   Teams: ${league.structureMeta.teamCount}`);
  console.log(`   Matches: ${league.structureMeta.matchCount}`);

  league.groups.forEach((group) => {
    console.log(`\n   Group ${group.name} · rating ${group.ratingRange.min}–${group.ratingRange.max}`);
    group.teams.forEach((team, index) => {
      console.log(`     ${index + 1}. ${team.name} (combined ${team.combinedRating})`);
    });
  });

  const playable = league.matches.filter((match) => !match.isRestRound);
  console.log("\n   Sample schedule:");
  playable.slice(0, 6).forEach((match) => {
    console.log(`     [${match.groupName} R${match.roundNumber}] ${match.homeTeamName} vs ${match.awayTeamName}`);
  });
  console.log("     …");
}

async function verifyHttp() {
  step(`Live API checks (${API_URL})`);

  try {
    const health = await fetch(`${API_URL}/api/health`);
    if (!health.ok) throw new Error(`health ${health.status}`);
    console.log("   OK GET /api/health");

    const loginRes = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "bdp01@gmail.com", password: "bdp01@123" }),
    });
    const login = await loginRes.json();
    if (!login.token) throw new Error(login.message || "login failed");
    console.log("   OK POST /api/auth/login (bdp01)");

    const leagueRes = await fetch(`${API_URL}/api/auth/leagues`, {
      headers: { Authorization: `Bearer ${login.token}` },
    });
    const leagueData = await leagueRes.json();
    const league = leagueData.leagues?.[0];
    if (!league?.groups?.length) throw new Error("leagues missing groups");
    console.log(`   OK GET /api/auth/leagues (${league.groups.length} groups, ${league.matches?.length || 0} schedule rows)`);
  } catch (error) {
    console.log(`   WARN API not reachable — start backend first: npm run dev`);
    console.log(`     (${error.message})`);
  }
}

function printTeamInstructions() {
  step("Team walkthrough");

  console.log(`
   1. Terminal A — backend:
      cd backend
      npm install && npm run dev

   2. Terminal B — frontend:
      cd frontend
      npm install && npm run dev

   3. Reset demo data anytime:
      cd backend && node scripts/demo.js

   4. Open UI:
      http://localhost:5173/signin
      login: bdp01@gmail.com / bdp01@123
      dashboard → Leagues → see groups + schedule

   API base: ${API_URL}
`);
}

async function main() {
  console.log("═══════════════════════════════════════");
  console.log(" VINISPORT — full demo reset");
  console.log("═══════════════════════════════════════");

  if (!process.env.MONGODB_URI) {
    console.error("Missing MONGODB_URI in backend/.env");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  await wipeDatabase();
  await pause(400);
  await seedPlayers();
  await pause(400);
  const league = await buildLeague();
  await pause(400);
  printSummary(league);
  await verifyHttp();
  printTeamInstructions();

  await mongoose.disconnect();
  console.log("Done.\n");
}

main().catch(async (error) => {
  console.error("\nDemo failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
