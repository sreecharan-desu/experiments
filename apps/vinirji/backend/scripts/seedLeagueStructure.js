require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const League = require("../models/League");
const { syncLeagueStructure } = require("../services/leagueScheduler");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  for (let i = 1; i <= 32; i += 1) {
    const num = String(i).padStart(2, "0");
    await User.updateOne(
      { email: `bdp${num}@gmail.com` },
      { $set: { rating: 1100 + i * 12 } },
    );
  }

  let league = await League.findOne({ leagueName: "Vinirji Open" });
  if (!league) {
    const creator = await User.findOne({ email: "bdp01@gmail.com" });
    league = await League.create({
      leagueName: "Vinirji Open",
      sport: "badminton",
      type: "doubles",
      registrationStartDate: new Date("2026-08-01"),
      registrationEndDate: new Date("2026-08-20"),
      tournamentStartDate: new Date("2026-08-25"),
      tournamentEndDate: new Date("2026-08-30"),
      entryFee: "free",
      createdByUserId: creator._id,
      createdByUsername: "BDP Player 01",
      createdByEmail: creator.email,
      joinedUsers: [],
    });
  }

  league.type = "doubles";

  league.joinedUsers = [];
  const users = await User.find({ email: /^bdp\d{2}@gmail\.com$/ }).sort({ email: 1 });

  users.forEach((user) => {
    league.joinedUsers.push({
      userId: user._id,
      username: user.fullName || `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
    });
  });

  await syncLeagueStructure(league, User);
  await league.save();

  console.log(JSON.stringify({
    leagueId: league._id,
    leagueName: league.leagueName,
    status: league.status,
    participants: league.structureMeta.participantCount,
    teams: league.structureMeta.teamCount,
    matches: league.structureMeta.matchCount,
    restRounds: league.structureMeta.restRoundCount,
    groups: league.groups.map((group) => ({
      name: group.name,
      teamCount: group.teams.length,
      ratingRange: group.ratingRange,
      teams: group.teams.map((team) => ({
        name: team.name,
        combinedRating: team.combinedRating,
      })),
    })),
    waitlisted: league.waitlistedPlayers.length,
    sampleMatches: league.matches.slice(0, 8),
  }, null, 2));

  await mongoose.disconnect();
})();
