/** Shared capacity defaults — prefer values stored on the league document. */

const DEFAULT_MAX_PARTICIPANTS = 32;
const DEFAULT_COURTS = 4;
const DEFAULT_GROUP_COUNT = 4;
const DEFAULT_TEAMS_PER_GROUP = 4;

const resolveMaxParticipants = (league, fallback = DEFAULT_MAX_PARTICIPANTS) => {
  const n = Number(league?.maxParticipants);
  return n > 0 ? n : fallback;
};

const resolveCourts = (league, fallback = DEFAULT_COURTS) => {
  const n = Number(league?.courts);
  return n > 0 ? n : fallback;
};

module.exports = {
  DEFAULT_MAX_PARTICIPANTS,
  DEFAULT_COURTS,
  DEFAULT_GROUP_COUNT,
  DEFAULT_TEAMS_PER_GROUP,
  resolveMaxParticipants,
  resolveCourts,
};
