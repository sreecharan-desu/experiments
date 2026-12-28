const User = require("../models/User");

const PLAYER_ID_START = 8000;

async function getNextPlayerId() {
  const latest = await User.findOne({ playerId: { $ne: null } })
    .sort({ playerId: -1 })
    .select("playerId")
    .lean();

  if (latest?.playerId) {
    return latest.playerId + 1;
  }

  return PLAYER_ID_START + 1;
}

module.exports = {
  PLAYER_ID_START,
  getNextPlayerId,
};
