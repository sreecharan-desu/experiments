#!/usr/bin/env node
/**
 * Prepare tomorrow's meeting demo event (IST):
 * - Start: Thu Aug 20, 2026 1:15 PM IST
 * - Registration closes: 1:00 PM IST
 * - Check-in / signup-withdraw lock: 1:05 PM IST (T−10 with autoOpenCheckIn)
 * Resets schedule/scores so admin can close registration live during the meeting.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const League = require("../models/League");
const User = require("../models/User");
const { setMutualPartner } = require("../utils/partnerUtils");

const EVENT_ID = process.env.MEETING_EVENT_ID || "6a85773e7a7e3b451796558a";

/** IST wall times → UTC Date */
const ist = (y, m, d, hh, mm = 0) => new Date(Date.UTC(y, m - 1, d, hh - 5, mm - 30));

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const league = await League.findById(EVENT_ID);
  if (!league) {
    throw new Error(`Event ${EVENT_ID} not found`);
  }

  const eventStart = ist(2026, 8, 20, 13, 15); // 1:15 PM IST
  const regEnd = ist(2026, 8, 20, 13, 0); // 1:00 PM IST
  const regStart = ist(2026, 8, 18, 9, 0);

  league.leagueName = "Bellevue Fixed Partner Doubles — Thu 1:15 PM";
  league.eventDateTime = eventStart;
  league.tournamentStartDate = eventStart;
  league.tournamentEndDate = new Date(eventStart.getTime() + 60 * 60 * 1000);
  league.registrationStartDate = regStart;
  league.registrationEndDate = regEnd;
  league.registrationStatus = "open";
  league.courts = 2;
  league.durationMinutes = 60;
  league.maxParticipants = 12;
  league.eventFormat = "fixed_partner_doubles";
  league.type = "doubles";
  league.playersPerTeam = 2;
  league.options = {
    publicSignup: true,
    organizerDirect: false,
    autoOpenCheckIn: true,
    waitingListAtCapacity: true,
    unrated: false,
    fullyMixedMixer: false,
  };

  // Clear schedule so meeting can demo close → groups → scores
  league.groupsGenerated = false;
  league.groupingBasis = undefined;
  league.groups = [];
  league.teams = [];
  league.matches = [];
  league.waitlistedPlayers = [];
  league.structureMeta = undefined;
  league.currentRound = 1;
  league.status = "open";

  // Ensure 12 main (bdp01–12) + waitlist (bdp13–18), partners 01-02 … 11-12
  const emails = [];
  for (let i = 1; i <= 18; i += 1) {
    emails.push(`bdp${String(i).padStart(2, "0")}@gmail.com`);
  }
  const users = await User.find({ email: { $in: emails } });
  const byEmail = new Map(users.map((u) => [u.email.toLowerCase(), u]));

  const displayName = (user) => {
    const full = String(user.fullName || "").trim();
    if (full) return full;
    return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
  };

  league.joinedUsers = emails.map((email, index) => {
    const user = byEmail.get(email);
    if (!user) throw new Error(`Missing demo user ${email}`);
    return {
      userId: user._id,
      username: displayName(user),
      email: user.email,
      playerId: user.playerId ?? null,
      rating: user.rating ?? 3.0,
      checkedIn: false,
      isWaitlisted: index >= 12,
      joinedAt: new Date(Date.now() - (18 - index) * 60_000),
      partnerUserId: null,
      partnerStatus: "none",
      partnerRequestedAt: null,
    };
  });

  for (let i = 0; i < 12; i += 2) {
    const a = String(league.joinedUsers[i].userId);
    const b = String(league.joinedUsers[i + 1].userId);
    setMutualPartner(league.joinedUsers, a, b);
  }

  await league.save();

  const fmt = (d) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: true });
  console.log("Meeting event ready:");
  console.log(`  id: ${league._id}`);
  console.log(`  start (IST): ${fmt(eventStart)}`);
  console.log(`  reg closes (IST): ${fmt(regEnd)}`);
  console.log(`  check-in opens (IST): ${fmt(new Date(eventStart.getTime() - 10 * 60 * 1000))}`);
  console.log(`  main: ${league.joinedUsers.filter((u) => !u.isWaitlisted).length}`);
  console.log(`  waitlist: ${league.joinedUsers.filter((u) => u.isWaitlisted).length}`);
  console.log(`  registrationStatus: ${league.registrationStatus}`);
  console.log(`  groupsGenerated: ${league.groupsGenerated}`);

  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
