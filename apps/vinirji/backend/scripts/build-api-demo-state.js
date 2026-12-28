#!/usr/bin/env node
/**
 * Build two playable events through HTTP APIs only (does not wipe or seed).
 *
 *  - Live mixer: scored via APIs, then dated as in-progress (started ~20m ago)
 *  - Past mixer: scored via APIs, then dated last Saturday (scoring locked)
 *
 * There is no admin API to edit event dates, so times are written in Mongo after the HTTP flow.
 *
 * Accounts are created with POST /api/auth/signup if missing:
 *   vinirjisportsadmin@gmail.com / VinirjiAdmin@123
 *   bdp01@gmail.com … bdp24@gmail.com / bdp##@123
 *
 * Usage: node scripts/build-api-demo-state.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const League = require("../models/League");

const API = process.env.API_URL || "http://localhost:5001";
const PLAYER_COUNT = 24;
const CLUB = "Sri Potti Sriramulu Badminton Club";

async function req(method, pathName, { token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${pathName}`, {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new Error(`${method} ${pathName} → ${response.status} ${data?.message || ""}`.trim());
  }
  return data;
}

async function login(email, password) {
  const data = await req("POST", "/api/auth/login", { body: { email, password } });
  if (!data?.token) throw new Error(`Login failed for ${email}`);
  return { token: data.token, user: data.user };
}

async function ensureLogin(email, password, firstName, lastName) {
  try {
    return await login(email, password);
  } catch (error) {
    const message = String(error.message || "");
    if (!message.includes("404") && !message.toLowerCase().includes("not registered")) {
      throw error;
    }
    await req("POST", "/api/auth/signup", {
      body: {
        firstName,
        lastName,
        email,
        password,
        confirm: password,
      },
    });
    return login(email, password);
  }
}

const atLocal = (base, addDays, hours, minutes) => {
  const date = new Date(base);
  date.setDate(date.getDate() + addDays);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const nextWeekday = (weekday, hours, minutes) => {
  const now = new Date();
  const add = (weekday - now.getDay() + 7) % 7 || 7;
  return atLocal(now, add, hours, minutes);
};

const lastWeekday = (weekday, hours, minutes) => {
  const now = new Date();
  const back = (now.getDay() - weekday + 7) % 7 || 7;
  return atLocal(now, -back, hours, minutes);
};

const passwordFor = (email) => {
  const n = String(email || "").match(/bdp(\d+)/i)?.[1];
  return n ? `bdp${n}@123` : "";
};

const matchFromSchedule = (payload, matchKey) => (
  (payload?.schedule?.courts || []).find((court) => court.match?.matchKey === matchKey)?.match
);

async function createMixer({ adminToken, name, eventStart }) {
  const regStart = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const regEnd = new Date(eventStart.getTime() - 15 * 60 * 1000);
  const data = await req("POST", "/api/auth/leagues", {
    token: adminToken,
    body: {
      leagueName: name,
      organizerClub: CLUB,
      sport: "badminton",
      type: "doubles",
      eventFormat: "standard_doubles_mixer",
      region: "seattle",
      location: "BBC - Bellevue",
      courts: 4,
      durationMinutes: 60,
      maxParticipants: PLAYER_COUNT,
      entryFee: "free",
      registrationStartDate: regStart.toISOString(),
      registrationEndDate: regEnd.toISOString(),
      tournamentStartDate: eventStart.toISOString(),
      tournamentEndDate: eventStart.toISOString(),
      eventDateTime: eventStart.toISOString(),
      options: {
        publicSignup: true,
        organizerDirect: false,
        autoOpenCheckIn: true,
        waitingListAtCapacity: true,
        unrated: false,
        fullyMixedMixer: false,
      },
    },
  });
  const id = data.league?.id || data.league?._id;
  if (!id) throw new Error(`Create failed for ${name}`);
  return String(id);
}

async function fillRoster(eventId, playerTokens, adminToken) {
  for (const token of playerTokens) {
    await req("POST", `/api/events/${eventId}/register`, { token });
  }
  const roster = await req("GET", `/api/events/${eventId}/participants`, { token: adminToken });
  const main = roster.main || [];
  for (const row of main) {
    await req("POST", `/api/events/${eventId}/participants/${row.userId}/check-in`, {
      token: adminToken,
      body: { checkedIn: true },
    });
  }
  const closed = await req("POST", `/api/events/${eventId}/close-registration`, {
    token: adminToken,
    body: { groupingBasis: "score" },
  });
  if (!closed.event?.groupsGenerated) {
    throw new Error(`Groups not generated: ${closed.message}`);
  }
}

const uid = (auth) => String(auth.user?.id || auth.user?._id || "");

const buildAuthForUserId = (auths = []) => {
  const byId = new Map(auths.map((auth) => [uid(auth), auth]));
  const sideAuth = (match, side, index = 0) => {
    const players = side === "home" ? match?.homePlayers : match?.awayPlayers;
    const playerId = String(players?.[index]?.userId || "");
    const auth = byId.get(playerId);
    if (!auth) throw new Error(`No login for ${side} player ${playerId}`);
    return auth;
  };
  return { sideAuth };
};

async function seedMatchFlow(eventId, adminToken, playerAuths) {
  const { sideAuth } = buildAuthForUserId(playerAuths);
  await req("POST", `/api/events/${eventId}/go-live`, { token: adminToken });
  const schedule = await req("GET", `/api/events/${eventId}/schedule?round=1`, { token: adminToken });
  const courts = schedule.schedule?.courts || [];
  if (courts.length < 2) throw new Error("Need at least two matches");

  const keys = courts.map((court) => court.match.matchKey);
  const matchForKey = (payload, key) => matchFromSchedule(payload, key) || courts.find((c) => c.match.matchKey === key)?.match;

  // Match 0: player propose → opponent confirm (completed)
  {
    const match = matchForKey(schedule, keys[0]);
    const home = sideAuth(match, "home");
    const away = sideAuth(match, "away");
    await req("POST", `/api/events/${eventId}/matches/${keys[0]}/score`, {
      token: home.token,
      body: { homeSets: [21, 21], awaySets: [12, 15] },
    });
    await req("POST", `/api/events/${eventId}/matches/${keys[0]}/score/confirm`, { token: away.token });
  }

  // Match 1: home proposes, away ignores
  {
    const match = matchForKey(schedule, keys[1]);
    const home = sideAuth(match, "home");
    const away = sideAuth(match, "away");
    await req("POST", `/api/events/${eventId}/matches/${keys[1]}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [18] },
    });
    await req("POST", `/api/events/${eventId}/matches/${keys[1]}/score/dismiss`, { token: away.token });
  }

  if (keys[2]) {
    // Match 2: home proposed — waiting on away to confirm
    const match = matchForKey(schedule, keys[2]);
    const home = sideAuth(match, "home");
    await req("POST", `/api/events/${eventId}/matches/${keys[2]}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [16] },
    });
  }

  if (keys[3]) {
    // Match 3: away asked to revise
    const match = matchForKey(schedule, keys[3]);
    const home = sideAuth(match, "home");
    const away = sideAuth(match, "away");
    await req("POST", `/api/events/${eventId}/matches/${keys[3]}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [19] },
    });
    await req("POST", `/api/events/${eventId}/matches/${keys[3]}/score/reject`, { token: away.token });
  }

  if (keys[4]) {
    // Match 4: left open for manual score entry
    void adminToken;
  }

  return keys.length;
}

(async () => {
  console.log(`Building demo state against ${API} (no seed / no wipe)\n`);

  const admin = await ensureLogin(
    "vinirjisportsadmin@gmail.com",
    "VinirjiAdmin@123",
    "Vinirji",
    "Sports Admin",
  );
  const playerAuths = [];
  const playerTokens = [];
  for (let i = 1; i <= PLAYER_COUNT; i += 1) {
    const num = String(i).padStart(2, "0");
    const auth = await ensureLogin(`bdp${num}@gmail.com`, `bdp${num}@123`, "BDP", `Player ${num}`);
    playerAuths.push(auth);
    playerTokens.push(auth.token);
  }
  console.log(`Logged in admin + ${PLAYER_COUNT} players (signup API used only if missing)`);

  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  const futureStart = nextWeekday(6, 20, 0);
  // Create the "past" mixer as a still-upcoming session so register/check-in/scores work.
  const stagingStart = nextWeekday(0, 19, 0);

  const futureId = await createMixer({
    adminToken: admin.token,
    name: `Vinirji Future Doubles Mixer (${stamp})`,
    eventStart: futureStart,
  });
  await fillRoster(futureId, playerTokens, admin.token);
  const futureMatches = await seedMatchFlow(futureId, admin.token, playerAuths);
  console.log(`Future event ${futureId} — ${futureMatches} round-1 matches, start ${futureStart.toString()}`);

  const pastId = await createMixer({
    adminToken: admin.token,
    name: `Vinirji Completed Doubles Mixer (${stamp})`,
    eventStart: stagingStart,
  });
  await fillRoster(pastId, playerTokens, admin.token);
  const pastMatches = await seedMatchFlow(pastId, admin.token, playerAuths);
  console.log(`Past event scored via APIs while upcoming (${pastMatches} matches)`);

  const pastStart = lastWeekday(6, 20, 0);
  const pastEnd = new Date(pastStart.getTime() + 60 * 60 * 1000);
  const pastRegStart = new Date(pastStart);
  pastRegStart.setDate(pastRegStart.getDate() - 7);
  const pastRegEnd = new Date(pastStart.getTime() - 15 * 60 * 1000);

  const liveStart = new Date(Date.now() - 20 * 60 * 1000);
  const liveEnd = new Date(liveStart.getTime() + 60 * 60 * 1000);
  const liveRegStart = new Date(liveStart);
  liveRegStart.setDate(liveRegStart.getDate() - 7);
  const liveRegEnd = new Date(liveStart.getTime() - 15 * 60 * 1000);

  await mongoose.connect(process.env.MONGODB_URI);
  await League.updateOne({ _id: futureId }, {
    leagueName: `Vinirji Live Doubles Mixer (${stamp})`,
    eventDateTime: liveStart,
    tournamentStartDate: liveStart,
    tournamentEndDate: liveEnd,
    registrationStartDate: liveRegStart,
    registrationEndDate: liveRegEnd,
    registrationStatus: "closed",
    status: "in_progress",
    durationMinutes: 60,
  });
  await League.updateOne({ _id: pastId }, {
    eventDateTime: pastStart,
    tournamentStartDate: pastStart,
    tournamentEndDate: pastEnd,
    registrationStartDate: pastRegStart,
    registrationEndDate: pastRegEnd,
    registrationStatus: "closed",
    status: "completed",
    durationMinutes: 60,
  });
  await mongoose.disconnect();
  console.log(`Live event ${futureId} — in progress ${liveStart.toString()} → ${liveEnd.toString()}`);
  console.log(`Past event ${pastId} — completed ${pastStart.toString()} (scoring locked)`);

  const inboxByEmail = [];
  for (let i = 1; i <= PLAYER_COUNT; i += 1) {
    const num = String(i).padStart(2, "0");
    const email = `bdp${num}@gmail.com`;
    const auth = await login(email, `bdp${num}@123`);
    const inbox = await req("GET", "/api/events/inbox/scores", { token: auth.token });
    const count = (inbox.items || []).length;
    if (count) inboxByEmail.push({ email, count, items: inbox.items });
  }

  const sampleEmail = inboxByEmail[0]?.email || "bdp01@gmail.com";
  const sample = await login(sampleEmail, passwordFor(sampleEmail));
  const upcoming = await req("GET", "/api/events?period=upcoming&time=all&region=all", { token: sample.token });
  const pastList = await req("GET", "/api/events?period=past&time=all&region=all", { token: sample.token });

  const inUpcoming = (upcoming.events || []).some((event) => String(event.id) === futureId);
  const inPast = (pastList.events || []).some((event) => String(event.id) === pastId);

  console.log(`\nPlayers with score notifications: ${inboxByEmail.length}`);
  inboxByEmail.forEach((row) => {
    console.log(`  ${row.email} — ${row.count} notice(s)`);
  });
  console.log(`Live listed under Upcoming: ${inUpcoming}`);
  console.log(`Completed listed under Past: ${inPast}`);
  console.log(`\nOpen as ${sampleEmail} / ${passwordFor(sampleEmail)}`);
  console.log(`  Live event: http://localhost:5173/events/${futureId}?sub=matches`);
  console.log("  Upcoming: http://localhost:5173/dashboard?view=leagues");
  console.log("  Past:     http://localhost:5173/dashboard?view=leagues&period=past");
  console.log("  Bell:     notifications (confirm / revise / waiting / revised score states)");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
