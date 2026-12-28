#!/usr/bin/env node
/**
 * API-only checks for every event format and creation option mode.
 * Usage: node scripts/e2e-event-modes.js
 * Expects seed-ubr-demo accounts (run seed first or let this script seed).
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const { spawnSync } = require("child_process");
const path = require("path");
const { EVENT_FORMATS } = require("../constants/eventFormats");

const API = process.env.API_URL || "http://localhost:5001";
const SKIP_SEED = process.env.SKIP_SEED === "1";
const CLUB = "Sri Potti Sriramulu Badminton Club";

const results = [];
const pass = (name, detail = "") => {
  results.push({ ok: true, name, detail });
  console.log(`PASS  ${name}${detail ? ` — ${detail}` : ""}`);
};
const fail = (name, detail = "") => {
  results.push({ ok: false, name, detail });
  console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
};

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
  return { status: response.status, data };
}

async function login(email, password) {
  const { status, data } = await req("POST", "/api/auth/login", { body: { email, password } });
  if (status !== 200 || !data?.token) {
    throw new Error(`Login failed for ${email}: ${status} ${data?.message || ""}`);
  }
  return { token: data.token, user: data.user };
}

const futureStart = (days = 14, hour = 19) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const baseEventBody = (name, eventStart, overrides = {}) => {
  const regStart = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const regEnd = new Date(eventStart.getTime() - 15 * 60 * 1000);
  return {
    leagueName: name,
    organizerClub: CLUB,
    sport: "badminton",
    type: overrides.type || "doubles",
    eventFormat: overrides.eventFormat || "standard_doubles_mixer",
    region: "seattle",
    location: "BBC - Bellevue",
    courts: 4,
    durationMinutes: 60,
    maxParticipants: overrides.maxParticipants ?? 24,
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
      ...(overrides.options || {}),
    },
  };
};

async function createEvent(adminToken, body) {
  const { status, data } = await req("POST", "/api/auth/leagues", {
    token: adminToken,
    body,
  });
  if (status !== 200 && status !== 201) {
    throw new Error(`Create failed (${status}): ${data?.message || ""}`);
  }
  const id = data?.league?.id || data?.league?._id;
  if (!id) throw new Error("Create response missing league id");
  return String(id);
}

async function registerPlayers(eventId, tokens) {
  for (const token of tokens) {
    const { status, data } = await req("POST", `/api/events/${eventId}/register`, { token });
    if (status !== 200) {
      throw new Error(`Register failed (${status}): ${data?.message || ""}`);
    }
  }
}

async function checkInAll(eventId, adminToken) {
  const roster = await req("GET", `/api/events/${eventId}/participants`, { token: adminToken });
  const main = roster.data?.main || [];
  for (const row of main) {
    const mark = await req("POST", `/api/events/${eventId}/participants/${row.userId}/check-in`, {
      token: adminToken,
      body: { checkedIn: true },
    });
    if (mark.status !== 200) {
      throw new Error(`Check-in failed for ${row.userId}: ${mark.status}`);
    }
  }
  return main.length;
}

async function closeAndSchedule(eventId, adminToken) {
  const close = await req("POST", `/api/events/${eventId}/close-registration`, {
    token: adminToken,
    body: { groupingBasis: "score" },
  });
  const generated = Boolean(close.data?.event?.groupsGenerated);
  const schedule = await req("GET", `/api/events/${eventId}/schedule?round=1`, { token: adminToken });
  const courts = schedule.data?.schedule?.courts?.length || 0;
  return { close, generated, courts };
}

(async () => {
  console.log(`\nEvent modes E2E against ${API}\n`);

  if (!SKIP_SEED) {
    const seeded = spawnSync("node", [path.join(__dirname, "seed-ubr-demo.js")], {
      cwd: path.join(__dirname, ".."),
      encoding: "utf8",
    });
    if (seeded.status !== 0) {
      console.error(seeded.stdout);
      console.error(seeded.stderr);
      throw new Error("Seed failed");
    }
    pass("fresh seed");
  }

  const admin = await login("vinirjisportsadmin@gmail.com", "VinirjiAdmin@123");
  const playerTokens = [];
  for (let i = 1; i <= 12; i += 1) {
    const num = String(i).padStart(2, "0");
    const auth = await login(`bdp${num}@gmail.com`, `bdp${num}@123`);
    playerTokens.push(auth.token);
  }
  pass("admin + 12 player logins");

  const meta = await req("GET", "/api/events/meta", { token: admin.token });
  (meta.status === 200 && meta.data?.eventFormats?.length)
    ? pass("event meta", `${meta.data.eventFormats.length} formats`)
    : fail("event meta", `${meta.status}`);

  let formatIndex = 0;
  for (const eventFormat of EVENT_FORMATS) {
    formatIndex += 1;
    const isSingles = eventFormat === "standard_singles_mixer";
    const tokens = isSingles ? playerTokens.slice(0, 8) : playerTokens;
    const start = futureStart(20 + formatIndex, 18 + (formatIndex % 4));
    const label = `[modes] ${eventFormat}`;
    try {
      const eventId = await createEvent(admin.token, baseEventBody(label, start, {
        eventFormat,
        type: isSingles ? "single" : "doubles",
        maxParticipants: isSingles ? 16 : 24,
      }));
      await registerPlayers(eventId, tokens);
      const checked = await checkInAll(eventId, admin.token);
      const { generated, courts } = await closeAndSchedule(eventId, admin.token);
      generated && courts > 0
        ? pass(`format ${eventFormat}`, `${checked} checked in · ${courts} courts`)
        : fail(`format ${eventFormat}`, `generated=${generated} courts=${courts}`);
    } catch (error) {
      fail(`format ${eventFormat}`, error.message);
    }
  }

  // organizerDirect — self signup blocked
  {
    const start = futureStart(40, 20);
    const eventId = await createEvent(admin.token, baseEventBody("[modes] organizer direct", start, {
      options: { organizerDirect: true, publicSignup: false },
      maxParticipants: 8,
    }));
    const reg = await req("POST", `/api/events/${eventId}/register`, { token: playerTokens[0] });
    reg.status === 400
      ? pass("option organizerDirect blocks signup", reg.data?.message || "")
      : fail("option organizerDirect blocks signup", `${reg.status} ${reg.data?.message}`);
  }

  // waitingListAtCapacity off — full event rejects signup
  {
    const start = futureStart(41, 20);
    const eventId = await createEvent(admin.token, baseEventBody("[modes] no waitlist", start, {
      maxParticipants: 4,
      options: { waitingListAtCapacity: false },
    }));
    await registerPlayers(eventId, playerTokens.slice(0, 4));
    const overflow = await req("POST", `/api/events/${eventId}/register`, {
      token: (await login("bdp13@gmail.com", "bdp13@123")).token,
    });
    overflow.status === 400
      ? pass("option no waitlist rejects at capacity", overflow.data?.message || "")
      : fail("option no waitlist rejects at capacity", `${overflow.status} waitlisted=${overflow.data?.waitlisted}`);
  }

  // autoOpenCheckIn off — player self check-in blocked
  {
    const start = futureStart(42, 20);
    const eventId = await createEvent(admin.token, baseEventBody("[modes] manual check-in", start, {
      maxParticipants: 8,
      options: { autoOpenCheckIn: false },
    }));
    await registerPlayers(eventId, playerTokens.slice(0, 4));
    const selfCheck = await req("POST", `/api/events/${eventId}/check-in`, { token: playerTokens[0] });
    selfCheck.status === 400
      ? pass("option manual check-in blocks self check-in", selfCheck.data?.message || "")
      : fail("option manual check-in blocks self check-in", `${selfCheck.status}`);
  }

  // fullyMixedMixer — schedule still generates
  {
    const start = futureStart(43, 20);
    const eventId = await createEvent(admin.token, baseEventBody("[modes] fully mixed", start, {
      options: { fullyMixedMixer: true },
    }));
    await registerPlayers(eventId, playerTokens);
    await checkInAll(eventId, admin.token);
    const { generated, courts } = await closeAndSchedule(eventId, admin.token);
    generated && courts > 0
      ? pass("option fullyMixedMixer generates schedule", `${courts} courts`)
      : fail("option fullyMixedMixer generates schedule", `generated=${generated} courts=${courts}`);
  }

  // unrated — confirmed match flagged unrated
  {
    const start = futureStart(44, 20);
    const eventId = await createEvent(admin.token, baseEventBody("[modes] unrated scores", start, {
      options: { unrated: true },
    }));
    await registerPlayers(eventId, playerTokens);
    await checkInAll(eventId, admin.token);
    const { generated, courts } = await closeAndSchedule(eventId, admin.token);
    if (!generated || !courts) {
      fail("option unrated event schedule", `generated=${generated} courts=${courts}`);
    } else {
      const schedule = await req("GET", `/api/events/${eventId}/schedule?round=1`, { token: admin.token });
      const matchKey = schedule.data?.schedule?.courts?.[0]?.match?.matchKey;
      await req("POST", `/api/events/${eventId}/go-live`, { token: admin.token });
      const propose = await req("POST", `/api/events/${eventId}/matches/${matchKey}/score`, {
        token: admin.token,
        body: { homeSets: [21], awaySets: [15] },
      });
      const match = (propose.data?.schedule?.courts || [])
        .find((court) => court.match?.matchKey === matchKey)?.match
        || propose.data?.event?.matches?.find?.((m) => m.matchKey === matchKey);
      const roster = propose.data?.event?.joinedUsers || [];
      const homeId = String(match?.homePlayers?.[0]?.userId || "");
      const awayId = String(match?.awayPlayers?.[0]?.userId || "");
      const homeEmail = roster.find((row) => String(row.userId) === homeId)?.email;
      const awayEmail = roster.find((row) => String(row.userId) === awayId)?.email;
      const home = await login(homeEmail, `bdp${String(homeEmail).match(/bdp(\d+)/i)?.[1]}@123`);
      const away = await login(awayEmail, `bdp${String(awayEmail).match(/bdp(\d+)/i)?.[1]}@123`);
      await req("POST", `/api/events/${eventId}/matches/${matchKey}/score/confirm`, { token: home.token });
      const final = await req("POST", `/api/events/${eventId}/matches/${matchKey}/score/confirm`, { token: away.token });
      const after = await req("GET", `/api/events/${eventId}/schedule?round=1`, { token: admin.token });
      const done = (after.data?.schedule?.courts || [])
        .find((court) => court.match?.matchKey === matchKey)?.match;
      final.status === 200 && done?.status === "completed"
        ? pass("option unrated score flow completes", `match status=${done?.status}`)
        : fail("option unrated score flow completes", `${final.status} status=${done?.status}`);
    }
  }

  // notifications inbox endpoint (if present)
  {
    const inbox = await req("GET", "/api/events/inbox/scores", { token: playerTokens[0] });
    inbox.status === 200
      ? pass("score inbox API", `${(inbox.data?.items || []).length} item(s)`)
      : fail("score inbox API", `${inbox.status}`);
    const feed = await req("GET", "/api/events/inbox/notifications?page=1&limit=5", { token: playerTokens[0] });
    feed.status === 200 || feed.status === 404
      ? pass("notifications feed API", feed.status === 404 ? "not deployed" : `${feed.data?.total ?? 0} today`)
      : fail("notifications feed API", `${feed.status}`);
  }

  const failed = results.filter((row) => !row.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    failed.forEach((row) => console.error(`  FAIL ${row.name}: ${row.detail}`));
    process.exit(1);
  }
  console.log("All event mode checks passed.\n");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
