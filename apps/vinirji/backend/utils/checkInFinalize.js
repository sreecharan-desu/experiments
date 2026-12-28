const { resolveMaxParticipants, DEFAULT_MAX_PARTICIPANTS } = require("../constants/capacity");
const User = require("../models/User");
const { syncLeagueStructure } = require("../services/leagueScheduler");
const {
  supportsPartners,
  getMainRosterCount,
  countMutualPairs,
  clearPartnerLink,
  clearPartnerRequest,
  getMinPlayers,
  autoPairRemainingPlayers,
} = require("./partnerUtils");
const {
  hasEventStarted,
  isEventCompleted,
} = require("./eventDisplay");

const hasCompletedScores = (league) => (
  Array.isArray(league.matches)
  && league.matches.some((match) => match.status === "completed")
);

/** Move unchecked main-roster players to the waitlist (newest first). */
const demoteUncheckedMainPlayers = (joinedUsers = []) => {
  const demoted = [];
  joinedUsers
    .filter((member) => !member.isWaitlisted && !member.checkedIn)
    .sort((a, b) => new Date(b.joinedAt || 0) - new Date(a.joinedAt || 0))
    .forEach((member) => {
      clearPartnerLink(joinedUsers, member.userId);
      clearPartnerRequest(joinedUsers, member.userId);
      member.isWaitlisted = true;
      member.checkedIn = false;
      demoted.push(member);
    });
  return demoted;
};

/**
 * Fill open main slots with checked-in waitlist players (earliest join first).
 * Unchecked waitlist players stay on the waitlist.
 */
const promoteCheckedInWaitlist = (joinedUsers = [], maxParticipants = DEFAULT_MAX_PARTICIPANTS) => {
  const max = resolveMaxParticipants({ maxParticipants });
  const promoted = [];
  const candidates = joinedUsers
    .filter((member) => member.isWaitlisted && member.checkedIn)
    .sort((a, b) => new Date(a.joinedAt || 0) - new Date(b.joinedAt || 0));

  candidates.forEach((member) => {
    if (getMainRosterCount(joinedUsers) >= max) return;
    member.isWaitlisted = false;
    // Keep checkedIn = true so they enter the schedule
    promoted.push(member);
  });
  return promoted;
};

/**
 * When check-in closes (event start):
 * 1) demote unchecked main → waitlist
 * 2) promote checked-in waitlist into free main slots
 * 3) close registration
 * 4) generate groups for checked-in main players
 *
 * Idempotent once groups exist (or scores are present).
 */
const finalizeCheckInWindow = async (league, { groupingBasis = "score" } = {}) => {
  if (!league) return { applied: false, reason: "missing" };
  if (isEventCompleted(league)) return { applied: false, reason: "completed" };
  if (!hasEventStarted(league)) return { applied: false, reason: "not_started" };
  if (league.groupsGenerated && hasCompletedScores(league)) {
    return { applied: false, reason: "scored" };
  }
  if (league.groupsGenerated && (league.matches || []).length > 0) {
    return { applied: false, reason: "already_generated" };
  }

  const basis = groupingBasis === "age" ? "age" : "score";
  const demoted = demoteUncheckedMainPlayers(league.joinedUsers || []);
  const promoted = promoteCheckedInWaitlist(
    league.joinedUsers || [],
    resolveMaxParticipants(league),
  );

  league.registrationStatus = "closed";
  if (!league.registrationEndDate || new Date(league.registrationEndDate) > new Date()) {
    league.registrationEndDate = new Date();
  }

  const checkedInPlayers = (league.joinedUsers || []).filter(
    (member) => !member.isWaitlisted && member.checkedIn,
  );

  if (checkedInPlayers.length === 0) {
    league.groupsGenerated = false;
    league.groups = [];
    league.teams = [];
    league.matches = [];
    await league.save();
    return {
      applied: true,
      demoted: demoted.length,
      promoted: promoted.length,
      message: "Check-in closed — no one checked in. No matches generated.",
    };
  }

  const usesPartners = supportsPartners(league.eventFormat);
  const minPlayers = getMinPlayers(league.type);

  if (usesPartners) {
    const userIds = checkedInPlayers.map((member) => member.userId);
    const userDocs = userIds.length
      ? await User.find({ _id: { $in: userIds } }).select("age rating").lean()
      : [];
    const userById = new Map(userDocs.map((user) => [String(user._id), user]));
    checkedInPlayers.forEach((member) => {
      const user = userById.get(String(member.userId));
      if (user?.age != null) member.age = user.age;
      if (user?.rating != null && member.rating == null) member.rating = user.rating;
    });
    autoPairRemainingPlayers(checkedInPlayers, { groupingBasis: basis });
  }

  const pairedCount = countMutualPairs(checkedInPlayers);
  const canGenerate = usesPartners
    ? pairedCount * 2 >= minPlayers
    : checkedInPlayers.length >= minPlayers;

  if (!canGenerate) {
    league.groupsGenerated = false;
    league.groups = [];
    league.teams = [];
    league.matches = [];
    await league.save();
    return {
      applied: true,
      demoted: demoted.length,
      promoted: promoted.length,
      message: usesPartners
        ? `Check-in closed — only ${checkedInPlayers.length} checked in; not enough paired players for matches`
        : `Check-in closed — only ${checkedInPlayers.length} checked in; not enough players for matches`,
    };
  }

  league.groupingBasis = basis;
  await syncLeagueStructure(league, User);
  await league.save();

  return {
    applied: true,
    demoted: demoted.length,
    promoted: promoted.length,
    checkedIn: checkedInPlayers.length,
    message: `Check-in closed — groups generated for ${checkedInPlayers.length} checked-in player(s)`,
  };
};

module.exports = {
  finalizeCheckInWindow,
  demoteUncheckedMainPlayers,
  promoteCheckedInWaitlist,
  hasCompletedScores,
};
