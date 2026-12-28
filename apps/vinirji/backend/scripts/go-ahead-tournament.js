#!/usr/bin/env node
/**
 * Meeting "go ahead" — after YOU create a tournament + events in the UI:
 *
 *   cd backend && npm run demo:go-ahead
 *   # or pin one: TOURNAMENT_ID=... npm run demo:go-ahead
 *   # or by name: npm run demo:go-ahead -- --name "Open"
 *
 * Does NOT wipe the DB. Uses existing BDP players (run npm run seed:ubr once beforehand).
 *
 * What it does (target < 2 min):
 *  1) Find the newest live tournament with events (or TOURNAMENT_ID / --name)
 *  2) Snap tournament + event timings so play has just started
 *  3) Enroll + check-in BDP players on every event (partners for doubles)
 *  4) Run check-in finalize → groups/schedule generate (same path as live start)
 *
 * Overview Events matrix (category × MS/WS/…):
 *  - Appears as soon as events are attached to the tournament (create / Add event).
 *  - It is NOT groups. Groups appear on each event after check-in closes at start.
 *  - NORMALIZES event titles to "OPEN MS" style and FAILS if Overview matrix would be empty.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const League = require("../models/League");
const Tournament = require("../models/Tournament");
const { splitName } = require("../utils/partnerUtils");
const { getLeagueCapacity } = require("../services/leagueScheduler");
const { finalizeCheckInWindow } = require("../utils/checkInFinalize");
const { normalizeEventTitle, assertOverviewMatrix } = require("./lib/overviewMatrix");

const PLAYERS_PER_EVENT = Number(process.env.GO_AHEAD_PLAYERS || 16); // even; enough for real group matches
const START_OFFSET_MS = Number(process.env.GO_AHEAD_STARTED_MS || 90_000); // started 90s ago

const argName = (() => {
  const idx = process.argv.indexOf("--name");
  return idx >= 0 ? String(process.argv[idx + 1] || "").trim() : "";
})();

const displayName = (user) => {
  const full = String(user.fullName || "").trim();
  if (full) return full;
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
};

const buildMember = (player, { checkedIn = true } = {}) => {
  const { firstName, lastName } = splitName(player, player.fullName);
  return {
    userId: player._id,
    username: displayName(player),
    email: String(player.email || "").toLowerCase(),
    playerId: player.playerId ?? null,
    rating: player.rating ?? 3.0,
    checkedIn,
    isWaitlisted: false,
    firstName,
    lastName,
    partnerUserId: null,
    partnerStatus: "none",
    partnerRequestedAt: null,
    joinedAt: new Date(),
  };
};

const resolveEventShape = (league) => {
  const name = String(league.leagueName || league.name || "").toUpperCase();
  // Name codes win (OPEN MS vs wrong stored type)
  if (/\b(MS|WS|BS|GS)\b/.test(name) || /SINGLES/.test(name)) {
    return { doubles: false, type: "single", eventFormat: "standard_singles_mixer" };
  }
  if (/\b(MD|WD|XD|BD|GD)\b/.test(name) || /DOUBLES/.test(name)) {
    return { doubles: true, type: "doubles", eventFormat: "fixed_partner_doubles" };
  }
  const format = String(league.eventFormat || league.ladderFormat || "").toLowerCase();
  const type = String(league.type || "").toLowerCase();
  if (type === "doubles" || /doubles|fixed_partner/.test(format)) {
    return { doubles: true, type: "doubles", eventFormat: "fixed_partner_doubles" };
  }
  return { doubles: false, type: "single", eventFormat: "standard_singles_mixer" };
};

const fmtIst = (d) =>
  new Date(d).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

async function resolveTournament() {
  if (process.env.TOURNAMENT_ID) {
    const t = await Tournament.findById(process.env.TOURNAMENT_ID).populate("eventIds");
    if (!t) throw new Error(`TOURNAMENT_ID not found: ${process.env.TOURNAMENT_ID}`);
    return t;
  }
  if (argName) {
    const t = await Tournament.findOne({ name: new RegExp(argName, "i") })
      .sort({ createdAt: -1 })
      .populate("eventIds");
    if (!t) throw new Error(`No tournament matching --name "${argName}"`);
    return t;
  }
  const t = await Tournament.findOne({ status: { $ne: "completed" } })
    .sort({ createdAt: -1 })
    .populate("eventIds");
  if (!t) throw new Error("No live tournament found. Create one in the UI first, then re-run.");
  return t;
}

async function loadBdpPlayers(count) {
  const emails = [];
  for (let i = 1; i <= Math.max(count, 8); i += 1) {
    emails.push(`bdp${String(i).padStart(2, "0")}@gmail.com`);
  }
  const users = await User.find({ email: { $in: emails } }).sort({ email: 1 });
  if (users.length < 4) {
    throw new Error(
      `Need BDP demo players (found ${users.length}). Run once: cd backend && npm run seed:ubr`,
    );
  }
  return users.slice(0, count);
}

async function prepEvent(league, players, { start, end, regStart, regEnd }) {
  const normalizedName = normalizeEventTitle(league.leagueName || league.name || "");
  if (normalizedName) league.leagueName = normalizedName;
  const shape = resolveEventShape(league);
  const doubles = shape.doubles;
  const need = doubles ? Math.max(4, PLAYERS_PER_EVENT - (PLAYERS_PER_EVENT % 2)) : PLAYERS_PER_EVENT;
  const slice = players.slice(0, Math.min(need, players.length));
  if (doubles && slice.length % 2 === 1) slice.pop();

  const capacity = getLeagueCapacity(doubles ? "doubles" : "single", slice.length);

  const roster = slice.map((p) => buildMember(p, { checkedIn: true }));
  if (doubles) {
    for (let i = 0; i + 1 < roster.length; i += 2) {
      roster[i].partnerUserId = roster[i + 1].userId;
      roster[i].partnerStatus = "confirmed";
      roster[i + 1].partnerUserId = roster[i].userId;
      roster[i + 1].partnerStatus = "confirmed";
    }
  }

  // Reset any partial schedule so finalize can generate cleanly
  league.joinedUsers = roster;
  league.maxParticipants = capacity.maxParticipants || Math.max(slice.length, 8);
  league.playersPerTeam = capacity.playersPerTeam || (doubles ? 2 : 1);
  league.type = shape.type;
  league.eventFormat = shape.eventFormat;
  league.ladderFormat = shape.eventFormat;
  // Prefer ~4 teams/group so we get real matches (default groupCount=4 would isolate each team)
  league.groupCount = 0;
  league.teamsPerGroup = 4;
  league.registrationStartDate = regStart;
  league.registrationEndDate = regEnd;
  league.tournamentStartDate = start;
  league.tournamentEndDate = end;
  league.eventDateTime = start;
  league.ladderDateTime = start;
  league.registrationStatus = "open"; // finalize closes it
  league.status = "in_progress";
  league.groupsGenerated = false;
  league.groups = [];
  league.teams = [];
  league.matches = [];
  league.structureMeta = undefined;
  league.currentRound = 1;
  league.options = {
    ...(league.options || {}),
    publicSignup: true,
    autoOpenCheckIn: true,
    waitingListAtCapacity: true,
    advancePerGroup: (league.options && league.options.advancePerGroup) || 2,
  };

  await league.save();

  // Allow finalize to run again if a prior broken run left groups w/ no matches
  league.groupsGenerated = false;
  league.groups = [];
  league.teams = [];
  league.matches = [];
  await league.save();

  const result = await finalizeCheckInWindow(league, { groupingBasis: "score" });
  let fresh = await League.findById(league._id);
  const matchCount = (fresh?.matches || []).filter((m) => !m.isRestRound).length;
  if (fresh && (!matchCount || !(fresh.groups || []).length)) {
    const { syncLeagueStructure } = require("../services/leagueScheduler");
    await syncLeagueStructure(fresh, User);
    await fresh.save();
    fresh = await League.findById(league._id);
  }
  return { league: fresh || league, result, doubles, rosterSize: roster.length };
}

(async () => {
  const t0 = Date.now();
  await mongoose.connect(process.env.MONGODB_URI);

  const tournament = await resolveTournament();
  const events = (tournament.eventIds || []).filter((e) => e && e._id);
  if (!events.length) {
    throw new Error(
      `Tournament "${tournament.name}" has no events yet. Add events in the UI, then re-run.`,
    );
  }

  // Fail early if titles wouldn't build Overview matrix (e.g. missing MS/MD code)
  assertOverviewMatrix(events.map((e) => ({
    _id: e._id || e,
    leagueName: normalizeEventTitle(e.leagueName || e.name || ""),
    name: e.leagueName || e.name || "",
  })));

  const start = new Date(Date.now() - START_OFFSET_MS);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const regStart = new Date(start.getTime() - 7 * 24 * 60 * 60 * 1000);
  const regEnd = new Date(start.getTime() - 5 * 60 * 1000);

  tournament.startDate = start;
  tournament.endDate = end;
  tournament.registrationStartDate = regStart;
  tournament.registrationEndDate = regEnd;
  tournament.status = "upcoming"; // hub still browseable; events are live
  tournament.timeline = {
    ...(tournament.timeline || {}),
    entryOpens: regStart,
    closingDeadline: regEnd,
    withdrawalDeadline: regEnd,
    startTournament: start,
    endTournament: end,
  };
  await tournament.save();

  const players = await loadBdpPlayers(Math.max(PLAYERS_PER_EVENT, 16));
  console.log(`\nGo-ahead → ${tournament.name} (${tournament._id})`);
  console.log(`Events: ${events.length} · players pool: ${players.length} · start (IST): ${fmtIst(start)}\n`);

  const summaries = [];
  for (const ev of events) {
    const league = await League.findById(ev._id || ev);
    if (!league) {
      console.warn(`  skip missing event ${ev._id || ev}`);
      continue;
    }
    const { result, doubles, rosterSize, league: fresh } = await prepEvent(league, players, {
      start,
      end,
      regStart,
      regEnd,
    });
    const groups = (fresh.groups || []).length;
    const matches = (fresh.matches || []).filter((m) => !m.isRestRound).length;
    summaries.push({
      name: fresh.leagueName || fresh.name,
      id: String(fresh._id),
      doubles,
      rosterSize,
      groups,
      matches,
      groupsGenerated: Boolean(fresh.groupsGenerated),
      reason: result?.reason || result?.message || (result?.applied ? "ok" : "n/a"),
    });
    console.log(
      `  ✓ ${fresh.leagueName || fresh.name}` +
        ` · ${doubles ? "doubles" : "singles"}` +
        ` · roster ${rosterSize}` +
        ` · groups ${groups}` +
        ` · matches ${matches}` +
        ` · ${result?.applied ? "finalized" : result?.reason || "skipped"}`,
    );
  }

  // Guard again after enroll/finalize — titles must still build Overview matrix
  const matrixEvents = [];
  for (const s of summaries) {
    const league = await League.findById(s.id);
    if (league) matrixEvents.push(league);
  }
  assertOverviewMatrix(matrixEvents);

  // Soft-link playerRegistrations for hub Players tab
  const byUser = new Map();
  for (const s of summaries) {
    const league = await League.findById(s.id);
    (league.joinedUsers || []).forEach((m) => {
      const key = String(m.userId);
      if (!byUser.has(key)) {
        byUser.set(key, {
          userId: m.userId,
          name: m.username || m.email || "Player",
          email: m.email,
          memberId: m.playerId ?? null,
          events: [],
          totalFee: 0,
          agreedToRegulations: true,
          registeredAt: new Date(),
        });
      }
      const row = byUser.get(key);
      row.events.push({
        eventId: league._id,
        eventName: s.name,
        partnerUserId: m.partnerUserId || null,
        fee: 0,
      });
    });
  }
  tournament.playerRegistrations = [...byUser.values()];
  tournament.markModified("playerRegistrations");
  await tournament.save();

  const ms = Date.now() - t0;
  console.log(`\nDone in ${(ms / 1000).toFixed(1)}s`);
  console.log("Open hub Overview → Events matrix (from create). Open an event → Groups/Matches.");
  console.log(`Hub: /dashboard?view=tournaments&tournamentId=${tournament._id}\n`);

  await mongoose.disconnect();
})().catch(async (err) => {
  console.error("\nGo-ahead failed:", err.message || err);
  try {
    await mongoose.disconnect();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
