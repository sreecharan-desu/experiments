#!/usr/bin/env node
/**
 * Vinisport demo seed — wipe DB, admin + 32 players, then:
 *  1) Standalone upcoming ladder: Vinirji Badminton Doubles Mixer (24 joined)
 *  2) Live tournament: Vinirji Open (OPEN MS + OPEN MD) — registration open
 *  3) Past completed tournament: Vinirji Classic 2026 (OPEN MS + OPEN MD)
 *     — registration closed, groups + main/consolation brackets fully scored
 *
 * Admin:  vinirjisportsadmin@gmail.com / VinirjiAdmin@123
 * Players: bdp01@gmail.com … bdp32@gmail.com / bdp##@123
 */

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const League = require("../models/League");
const Tournament = require("../models/Tournament");
const { ADMIN_EMAIL } = require("../constants/admin");
const { getNextPlayerId } = require("../utils/playerId");
const { getLeagueCapacity, syncLeagueStructure, appendEliminationBrackets, propagateBracketWinner } = require("../services/leagueScheduler");
const { buildTeamStandingsByGroup } = require("../utils/matchSchedule");
const { splitName } = require("../utils/partnerUtils");

const PLAYER_COUNT = 32;
const REGISTERED_COUNT = 24;
const CLUB_NAME = "Sri Potti Sriramulu Badminton Club";

const buildMemberEntry = (player, { checkedIn = false } = {}) => {
  const { firstName, lastName } = splitName(player, player.fullName);
  return {
    userId: player._id,
    username: player.fullName || `${player.firstName} ${player.lastName}`.trim(),
    email: String(player.email || "").toLowerCase(),
    playerId: player.playerId ?? null,
    rating: player.rating ?? null,
    checkedIn,
    isWaitlisted: false,
    firstName,
    lastName,
    partnerUserId: null,
    joinedAt: new Date(),
  };
};

const nextSaturdayAt = (hours, minutes = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(hours, minutes, 0, 0);
  return d;
};

const daysAgo = (n, hours = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hours, 0, 0, 0);
  return d;
};

const scoreMatch = (match, homeWins = true) => {
  if (!match || match.isRestRound || !match.homeTeamKey || !match.awayTeamKey) return match;
  // Best of 3 style scores for main; single game ok for consolation/group
  if (match.stage === "consolation") {
    match.homeSets = homeWins ? [21] : [18];
    match.awaySets = homeWins ? [15] : [21];
  } else {
    match.homeSets = homeWins ? [21, 19, 21] : [19, 21, 18];
    match.awaySets = homeWins ? [15, 21, 17] : [21, 16, 21];
  }
  match.status = "completed";
  match.completedAt = new Date();
  match.scoreProposal = {
    ...(match.scoreProposal || {}),
    status: "confirmed",
  };
  return match;
};

/** Complete every real match; prefer higher combinedRating as winner when available. */
const completeAllMatches = (league) => {
  const teamRating = new Map((league.teams || []).map((t) => [t.teamKey, t.combinedRating ?? 0]));
  (league.matches || []).forEach((match, index) => {
    if (match.isRestRound || !match.homeTeamKey || !match.awayTeamKey) return;
    const homeR = teamRating.get(match.homeTeamKey) ?? 0;
    const awayR = teamRating.get(match.awayTeamKey) ?? 0;
    const homeWins = homeR === awayR ? index % 2 === 0 : homeR >= awayR;
    scoreMatch(match, homeWins);
  });
};

const finishEliminationWithPropagation = (league) => {
  // Complete rounds in order so propagateBracketWinner can fill TBD slots
  let guard = 0;
  while (guard < 40) {
    guard += 1;
    const pending = (league.matches || []).filter(
      (m) => !m.isRestRound
        && (m.stage === "main" || m.stage === "consolation")
        && m.status !== "completed"
        && m.homeTeamKey
        && m.awayTeamKey,
    );
    if (!pending.length) break;
    pending.sort((a, b) => (a.eventRound || 0) - (b.eventRound || 0) || (a.roundNumber || 0) - (b.roundNumber || 0));
    const match = pending[0];
    const teamRating = new Map((league.teams || []).map((t) => [t.teamKey, t.combinedRating ?? 0]));
    const homeR = teamRating.get(match.homeTeamKey) ?? 0;
    const awayR = teamRating.get(match.awayTeamKey) ?? 0;
    scoreMatch(match, homeR >= awayR);
    propagateBracketWinner(league, match);
  }
};

const createCompletedEvent = async ({
  admin,
  players,
  name,
  type,
  format,
  sliceStart,
  sliceCount,
  startDate,
  endDate,
  tournamentId,
  tournamentName,
  organizerClub,
  location,
}) => {
  const capacity = getLeagueCapacity(type === "doubles" ? "doubles" : "single", sliceCount);
  const slice = players.slice(sliceStart, sliceStart + sliceCount);
  const roster = slice.map((p) => buildMemberEntry(p, { checkedIn: true }));
  // Mutual partners for fixed_partner_doubles so syncLeagueStructure builds teams
  if (type === "doubles") {
    for (let i = 0; i + 1 < roster.length; i += 2) {
      roster[i].partnerUserId = roster[i + 1].userId;
      roster[i + 1].partnerUserId = roster[i].userId;
    }
  }

  let league = await League.create({
    leagueName: name,
    sport: "badminton",
    type,
    eventFormat: format,
    ladderFormat: format,
    entryFee: "$70 1st event, $15 additional",
    organizerClub,
    createdByUserId: admin._id,
    createdByUsername: organizerClub,
    createdByEmail: admin.email,
    region: "seattle",
    location,
    courts: 4,
    maxParticipants: capacity.maxParticipants,
    playersPerTeam: capacity.playersPerTeam,
    groupCount: 0,
    teamsPerGroup: 0,
    registrationStatus: "closed",
    groupsGenerated: false,
    registrationStartDate: new Date(startDate.getTime() - 21 * 24 * 60 * 60 * 1000),
    registrationEndDate: new Date(startDate.getTime() - 2 * 24 * 60 * 60 * 1000),
    tournamentStartDate: startDate,
    tournamentEndDate: endDate,
    eventDateTime: startDate,
    ladderDateTime: startDate,
    joinedUsers: roster,
    tournamentId: tournamentId || null,
    tournamentName: tournamentName || "",
    status: "in_progress",
    options: { advancePerGroup: 2 },
  });

  league = await League.findById(league._id);
  await syncLeagueStructure(league, User);
  completeAllMatches(league);

  const standings = buildTeamStandingsByGroup(league);
  appendEliminationBrackets(league, standings);
  finishEliminationWithPropagation(league);

  // Mark any remaining filled matches complete
  completeAllMatches(league);
  league.status = "completed";
  league.registrationStatus = "closed";
  league.groupsGenerated = true;
  await league.save();
  return league;
};

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  console.log("Clearing database...");
  await User.deleteMany({});
  await League.deleteMany({});
  await Tournament.deleteMany({});

  const adminPlayerId = await getNextPlayerId();
  const admin = await User.create({
    firstName: "Vinirji",
    lastName: "Sports Admin",
    email: ADMIN_EMAIL,
    password: "VinirjiAdmin@123",
    playerId: adminPlayerId,
    role: "admin",
    region: "seattle",
    fullName: "Vinirji Sports Admin",
    rating: 5500,
  });

  console.log(`Admin: ${admin.email} / VinirjiAdmin@123 (Player #${admin.playerId})`);

  const players = [];
  for (let i = 1; i <= PLAYER_COUNT; i += 1) {
    const num = String(i).padStart(2, "0");
    const playerId = await getNextPlayerId();
    const player = await User.create({
      firstName: "BDP",
      lastName: `Player ${num}`,
      fullName: `BDP Player ${num}`,
      email: `bdp${num}@gmail.com`,
      password: `bdp${num}@123`,
      playerId,
      role: "player",
      region: i % 3 === 0 ? "boston" : i % 2 === 0 ? "seattle" : "other",
      rating: 1100 + i * 12 + (i % 5) * 7,
      age: 20 + (i % 15),
      gender: i % 3 === 0 ? "Female" : "Male",
      city: i % 3 === 0 ? "Boston" : i % 2 === 0 ? "Bellevue" : "Portland",
    });
    players.push(player);
  }

  console.log(`Created ${PLAYER_COUNT} players (bdp01@gmail.com … bdp32@gmail.com)`);

  // --- 1) Standalone upcoming doubles mixer ---
  const eventDate = nextSaturdayAt(20, 0);
  const regStart = new Date(eventDate);
  regStart.setDate(regStart.getDate() - 7);
  const regEnd = new Date(eventDate.getTime() - 15 * 60 * 1000);
  const eventEnd = new Date(eventDate.getTime() + 60 * 60 * 1000);
  const capacity = getLeagueCapacity("doubles", 24);

  await League.create({
    leagueName: "Vinirji Badminton Doubles Mixer",
    sport: "badminton",
    type: "doubles",
    eventFormat: "fixed_partner_doubles",
    entryFee: "free",
    organizerClub: CLUB_NAME,
    createdByUserId: admin._id,
    createdByUsername: CLUB_NAME,
    createdByEmail: admin.email,
    region: "seattle",
    location: "BBC - Bellevue",
    courts: 4,
    maxParticipants: capacity.maxParticipants,
    playersPerTeam: capacity.playersPerTeam,
    groupCount: 0,
    teamsPerGroup: 0,
    registrationStatus: "open",
    groupsGenerated: false,
    registrationStartDate: regStart,
    registrationEndDate: regEnd,
    tournamentStartDate: eventDate,
    tournamentEndDate: eventEnd,
    eventDateTime: eventDate,
    joinedUsers: players.slice(0, REGISTERED_COUNT).map((p) => buildMemberEntry(p)),
  });
  console.log("Standalone ladder: Vinirji Badminton Doubles Mixer (24 joined)");

  // --- 2) Live Vinirji Open (upcoming) ---
  const liveStart = nextSaturdayAt(9, 0);
  const liveEnd = new Date(liveStart);
  liveEnd.setDate(liveEnd.getDate() + 1);
  liveEnd.setHours(18, 0, 0, 0);
  const liveRegOpen = new Date(liveStart);
  liveRegOpen.setDate(liveRegOpen.getDate() - 30);
  const liveRegClose = new Date(liveStart);
  liveRegClose.setDate(liveRegClose.getDate() - 7);

  const liveEvents = [];
  for (const cfg of [
    { name: "OPEN MS", type: "single", format: "standard_singles_mixer", max: 32, start: 0, count: 12 },
    { name: "OPEN MD", type: "doubles", format: "fixed_partner_doubles", max: 32, start: 0, count: 16 },
  ]) {
    const cap = getLeagueCapacity(cfg.type === "doubles" ? "doubles" : "single", cfg.max);
    const ev = await League.create({
      leagueName: cfg.name,
      sport: "badminton",
      type: cfg.type,
      eventFormat: cfg.format,
      ladderFormat: cfg.format,
      entryFee: "$70 1st event, $15 additional",
      organizerClub: "Vinirji Sports",
      createdByUserId: admin._id,
      createdByUsername: "Vinirji Sports",
      createdByEmail: admin.email,
      region: "seattle",
      location: "BBC - Bellevue",
      courts: 6,
      maxParticipants: cfg.max,
      playersPerTeam: cap.playersPerTeam,
      registrationStatus: "open",
      groupsGenerated: false,
      registrationStartDate: liveRegOpen,
      registrationEndDate: liveRegClose,
      tournamentStartDate: liveStart,
      tournamentEndDate: liveEnd,
      eventDateTime: liveStart,
      ladderDateTime: liveStart,
      joinedUsers: players.slice(cfg.start, cfg.start + cfg.count).map((p) => buildMemberEntry(p)),
    });
    liveEvents.push(ev);
  }

  const liveTournament = await Tournament.create({
    name: "Vinirji Open",
    sport: "badminton",
    organizerClub: "Vinirji Sports",
    location: "Bellevue, U.S.A.",
    country: "USA",
    region: "seattle",
    startDate: liveStart,
    endDate: liveEnd,
    registrationStartDate: liveRegOpen,
    registrationEndDate: liveRegClose,
    entryFee: "$70 1st event, $15 additional",
    description: "Vinirji Open — live registration. OPEN MS and OPEN MD wrap the same ladder/event flow.",
    venueDetails: "BBC - Bellevue",
    rules: "Main Draw + Consolation. Groups auto-generate at event start for checked-in players.",
    badgeText: "VO",
    status: "upcoming",
    timeline: {
      entryOpens: liveRegOpen,
      closingDeadline: liveRegClose,
      withdrawalDeadline: liveRegClose,
      startTournament: liveStart,
      endTournament: liveEnd,
    },
    organization: { name: "Vinirji Sports", website: "" },
    venue: {
      name: "BBC - Bellevue",
      address: "",
      city: "Bellevue",
      state: "WA",
      zipCode: "",
      country: "U.S.A.",
    },
    contact: {
      name: "Vinirji Sports Admin",
      phone: "",
      email: admin.email,
    },
    pricing: { firstEventFee: 70, additionalEventFee: 15, currency: "USD" },
    participationLimit: { maxTotal: 3, maxSingles: 3, maxDoubles: 3, maxMixed: 3 },
    regulations: {
      datesText: `${liveStart.toDateString()}\n${liveEnd.toDateString()}`,
      locationText: "BBC - Bellevue",
      formatText: "Main Draw + Consolation Draw\nGroup stage then elimination. Guaranteed 2 matches.",
      rulesText: "Groups generate automatically when check-in closes at event start.",
      entryFeesText: "1st event - $70\nAdditional events - $15/event",
      waiverText: "I certify that I am physically fit and agree to the Vinirji Open liability waiver.",
    },
    eventIds: liveEvents.map((e) => e._id),
    createdByUserId: admin._id,
    createdByUsername: "Vinirji Sports",
    createdByEmail: admin.email,
  });

  await League.updateMany(
    { _id: { $in: liveEvents.map((e) => e._id) } },
    { $set: { tournamentId: liveTournament._id, tournamentName: liveTournament.name } },
  );
  console.log(`Live tournament: ${liveTournament.name} (${liveEvents.length} events)`);

  // --- 3) Past completed tournament ---
  const pastStart = daysAgo(21, 9);
  const pastEnd = daysAgo(20, 18);
  const pastOrg = "Vinirji Sports";
  const pastLoc = "BBC - Bellevue";

  // Create tournament shell first so events can reference it
  const pastTournament = await Tournament.create({
    name: "Vinirji Classic 2026",
    sport: "badminton",
    organizerClub: pastOrg,
    location: "Bellevue, U.S.A.",
    country: "USA",
    region: "seattle",
    startDate: pastStart,
    endDate: pastEnd,
    registrationStartDate: daysAgo(45, 0),
    registrationEndDate: daysAgo(28, 23),
    entryFee: "$70 1st event, $15 additional",
    description: "Completed showcase tournament — groups, main draw, and consolation fully scored.",
    venueDetails: "BBC - Bellevue",
    rules: "Main Draw + Consolation. All events completed.",
    badgeText: "VC",
    status: "completed",
    timeline: {
      entryOpens: daysAgo(45, 0),
      closingDeadline: daysAgo(28, 23),
      withdrawalDeadline: daysAgo(28, 23),
      startTournament: pastStart,
      endTournament: pastEnd,
      drawPostingDate: daysAgo(25, 12),
      schedulePostingDate: daysAgo(23, 12),
    },
    organization: { name: pastOrg, website: "" },
    venue: {
      name: "BBC - Bellevue",
      address: "",
      city: "Bellevue",
      state: "WA",
      zipCode: "",
      country: "U.S.A.",
    },
    contact: {
      name: "Vinirji Sports Admin",
      phone: "",
      email: admin.email,
    },
    pricing: { firstEventFee: 70, additionalEventFee: 15, currency: "USD" },
    participationLimit: { maxTotal: 3, maxSingles: 3, maxDoubles: 3, maxMixed: 3 },
    regulations: {
      datesText: `${pastStart.toDateString()}\n${pastEnd.toDateString()}`,
      locationText: "BBC - Bellevue",
      formatText: "Main Draw + Consolation Draw — completed.",
      rulesText: "Showcase of a fully completed tournament with scored group and knockout matches.",
      entryFeesText: "1st event - $70\nAdditional events - $15/event",
      waiverText: "I certify that I am physically fit and agree to the Vinirji Classic liability waiver.",
    },
    eventIds: [],
    createdByUserId: admin._id,
    createdByUsername: pastOrg,
    createdByEmail: admin.email,
  });

  const pastMs = await createCompletedEvent({
    admin,
    players,
    name: "OPEN MS",
    type: "single",
    format: "standard_singles_mixer",
    sliceStart: 0,
    sliceCount: 12,
    startDate: pastStart,
    endDate: pastEnd,
    tournamentId: pastTournament._id,
    tournamentName: pastTournament.name,
    organizerClub: pastOrg,
    location: pastLoc,
  });

  const pastMd = await createCompletedEvent({
    admin,
    players,
    name: "OPEN MD",
    type: "doubles",
    format: "fixed_partner_doubles",
    sliceStart: 12,
    sliceCount: 16,
    startDate: pastStart,
    endDate: pastEnd,
    tournamentId: pastTournament._id,
    tournamentName: pastTournament.name,
    organizerClub: pastOrg,
    location: pastLoc,
  });

  pastTournament.eventIds = [pastMs._id, pastMd._id];
  pastTournament.status = "completed";
  await pastTournament.save();

  const msDone = (pastMs.matches || []).filter((m) => m.status === "completed").length;
  const mdDone = (pastMd.matches || []).filter((m) => m.status === "completed").length;
  console.log(`Past tournament: ${pastTournament.name} (completed)`);
  console.log(`  OPEN MS: ${pastMs.matches?.length || 0} matches (${msDone} completed), groups=${pastMs.groups?.length || 0}`);
  console.log(`  OPEN MD: ${pastMd.matches?.length || 0} matches (${mdDone} completed), groups=${pastMd.groups?.length || 0}`);

  await mongoose.disconnect();
  console.log("\nDone.");
  console.log("  Ladders: http://localhost:5173/dashboard?view=leagues");
  console.log("  Tournaments upcoming: Vinirji Open");
  console.log("  Tournaments past: Vinirji Classic 2026");
  console.log("  Admin login:  vinirjisportsadmin@gmail.com / VinirjiAdmin@123");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
