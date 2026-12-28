require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const League = require("../models/League");
const { syncLeagueStructure } = require("../services/leagueScheduler");

const LEAGUE_NAME = "Vinirji Open";

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const league = await League.findOne({ leagueName: LEAGUE_NAME });
  if (!league) {
    throw new Error(`League "${LEAGUE_NAME}" not found. Run the video demo part 1 first.`);
  }

  for (let i = 3; i <= 32; i += 1) {
    const num = String(i).padStart(2, "0");
    const email = `bdp${num}@gmail.com`;
    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        firstName: "BDP",
        lastName: `Player ${num}`,
        email,
        password: `bdp${num}@123`,
        rating: 1100 + i * 12 + (i % 5) * 7,
      });
    }

    const alreadyJoined = league.joinedUsers.some(
      (member) => String(member.userId) === String(user._id),
    );

    if (!alreadyJoined) {
      league.joinedUsers.push({
        userId: user._id,
        username: `${user.firstName} ${user.lastName}`,
        email: user.email,
      });
    }
  }

  await syncLeagueStructure(league, User);
  await league.save();

  console.log(JSON.stringify({
    league: league.leagueName,
    status: league.status,
    players: league.structureMeta.participantCount,
    teams: league.structureMeta.teamCount,
    matches: league.structureMeta.matchCount,
    groups: league.groups.map((group) => ({
      name: group.name,
      teams: group.teams.length,
    })),
  }, null, 2));

  await mongoose.disconnect();
})();
