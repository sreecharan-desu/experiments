const { EVENT_FORMAT_LABELS } = require("../constants/eventFormats");
const {
  buildDisplayTitle,
  isEventCompleted,
  isCheckInOpen,
  getCheckInOpensInMinutes,
  getCheckInOpensInSeconds,
  getCheckInOpensAtMs,
  isSignupLocked,
  isSignupWithdrawLocked,
  isWithdrawLocked,
  isOutsideRegistrationWindow,
  canManagePartnersForEvent,
} = require("./eventDisplay");
const { getEventOptions } = require("./eventOptions");
const { getTotalEventRounds } = require("./matchSchedule");
const { getMainRosterCount } = require("./partnerUtils");

const getMemberState = (league, currentUserId) => {
  const userId = String(currentUserId || "");
  const member = (league.joinedUsers || []).find(
    (entry) => String(entry.userId) === userId,
  );
  return {
    hasJoined: Boolean(member),
    isCheckedIn: Boolean(member?.checkedIn),
    isWaitlisted: Boolean(member?.isWaitlisted),
  };
};

const mapLeagueForUser = (league, currentUserId, options = {}) => {
  const userId = String(currentUserId || "");
  const isAdmin = options.isAdmin || false;
  const memberState = getMemberState(league, currentUserId);
  const canViewRoster = true;

  const joinedUsers = canViewRoster && Array.isArray(league.joinedUsers)
    ? league.joinedUsers.map((member) => ({
      userId: member.userId,
      username: member.username,
      email: member.email,
      playerId: member.playerId ?? null,
      rating: member.rating ?? null,
      checkedIn: Boolean(member.checkedIn),
      joinedAt: member.joinedAt,
    }))
    : [];

  const joinedCount = Array.isArray(league.joinedUsers) ? league.joinedUsers.length : 0;
  const mainRosterCount = getMainRosterCount(league.joinedUsers);
  const waitlistCount = (league.joinedUsers || []).filter((member) => member.isWaitlisted).length;
  const maxParticipants = league.maxParticipants ?? 32;
  const eventFormat = league.eventFormat || "standard_doubles_mixer";
  const hasSchedule = Boolean(league.groupsGenerated);
  const totalRounds = hasSchedule ? getTotalEventRounds(league.matches || []) : 0;
  const eventOptions = getEventOptions(league);
  const teamsCheckedIn = Math.floor(
    (league.joinedUsers || []).filter((member) => member.checkedIn && !member.isWaitlisted).length
    / (league.playersPerTeam || (league.type === "doubles" ? 2 : 1)),
  );

  return {
    id: league._id,
    leagueName: league.leagueName,
    sport: league.sport,
    type: league.type,
    eventFormat,
    eventFormatLabel: EVENT_FORMAT_LABELS[eventFormat] || eventFormat,
    registrationStartDate: league.registrationStartDate,
    registrationEndDate: league.registrationEndDate,
    tournamentStartDate: league.tournamentStartDate,
    tournamentEndDate: league.tournamentEndDate,
    eventDateTime: league.eventDateTime,
    entryFee: league.entryFee,
    organizerClub: league.organizerClub || league.createdByUsername || "",
    createdByUsername: league.organizerClub || league.createdByUsername,
    createdByEmail: league.createdByEmail,
    region: league.region || "other",
    location: league.location || "",
    courts: league.courts ?? null,
    durationMinutes: league.durationMinutes ?? 60,
    matchCount: (league.matches || []).filter((match) => !match.isRestRound).length,
    options: eventOptions,
    registrationStatus: league.registrationStatus || "open",
    groupingBasis: league.groupingBasis || null,
    groupsGenerated: Boolean(league.groupsGenerated),
    currentRound: league.currentRound || 1,
    hasSchedule,
    totalRounds,
    teamsCheckedIn,
    mainRosterCount,
    waitlistCount,
    maxParticipants,
    status: league.status || "open",
    joinedCount: mainRosterCount,
    canViewRoster,
    joinedUsers,
    groups: canViewRoster && league.groupsGenerated ? (league.groups || []) : [],
    teams: canViewRoster && league.groupsGenerated ? (league.teams || []) : [],
    matches: canViewRoster && league.groupsGenerated ? (league.matches || []) : [],
    waitlistedPlayers: canViewRoster ? (league.waitlistedPlayers || []) : [],
    structureMeta: canViewRoster && league.groupsGenerated ? (league.structureMeta || null) : null,
    hasJoined: memberState.hasJoined,
    isCheckedIn: memberState.isCheckedIn,
    isWaitlisted: memberState.isWaitlisted,
    canCheckIn: isCheckInOpen(league),
    checkInOpensInMinutes: getCheckInOpensInMinutes(league),
    checkInOpensInSeconds: getCheckInOpensInSeconds(league),
    checkInOpensAt: (() => {
      const ms = getCheckInOpensAtMs(league);
      return ms == null ? null : new Date(ms).toISOString();
    })(),
    signupWithdrawLocked: isSignupLocked(league),
    signupLocked: isSignupLocked(league),
    registrationWindow: isOutsideRegistrationWindow(league) || "open",
    canSignUp: eventOptions.publicSignup
      && !eventOptions.organizerDirect
      && (league.registrationStatus || "open") === "open"
      && !isSignupLocked(league)
      && !isOutsideRegistrationWindow(league),
    canWithdraw: (league.registrationStatus || "open") === "open"
      && !isWithdrawLocked(league)
      && memberState.hasJoined
      && !(Boolean(league.groupsGenerated) && !memberState.isWaitlisted),
    canManagePartners: canManagePartnersForEvent(league),
    isOverCapacity: mainRosterCount >= maxParticipants,
    isCompleted: isEventCompleted(league),
    displayTitle: buildDisplayTitle(league),
    canManage: isAdmin,
    createdAt: league.createdAt,
  };
};

const mapEventSummary = (league, currentUserId, options = {}) => {
  const mapped = mapLeagueForUser(league, currentUserId, options);
  const eventDate = league.eventDateTime || league.tournamentStartDate;

  return {
    id: mapped.id,
    name: mapped.leagueName,
    displayTitle: mapped.displayTitle,
    sport: mapped.sport,
    type: mapped.type,
    eventFormat: mapped.eventFormat,
    eventFormatLabel: mapped.eventFormatLabel,
    eventDate,
    location: mapped.location,
    organizerClub: mapped.organizerClub,
    region: mapped.region,
    courts: mapped.courts,
    durationMinutes: mapped.durationMinutes,
    options: mapped.options,
    entryFee: mapped.entryFee,
    joinedCount: mapped.mainRosterCount,
    waitlistCount: mapped.waitlistCount,
    maxParticipants: mapped.maxParticipants,
    registrationStatus: mapped.registrationStatus,
    registrationWindow: mapped.registrationWindow,
    registrationStartDate: mapped.registrationStartDate,
    registrationEndDate: mapped.registrationEndDate,
    signupLocked: mapped.signupLocked,
    status: mapped.status,
    hasJoined: mapped.hasJoined,
    isCheckedIn: mapped.isCheckedIn,
    isWaitlisted: mapped.isWaitlisted,
    canCheckIn: mapped.canCheckIn,
    checkInOpensInMinutes: mapped.checkInOpensInMinutes,
    checkInOpensInSeconds: mapped.checkInOpensInSeconds,
    checkInOpensAt: mapped.checkInOpensAt,
    signupWithdrawLocked: mapped.signupWithdrawLocked,
    canSignUp: mapped.canSignUp,
    canWithdraw: mapped.canWithdraw,
    canManagePartners: mapped.canManagePartners,
    isOverCapacity: mapped.isOverCapacity,
    isCompleted: mapped.isCompleted,
    canManage: mapped.canManage,
    groupsGenerated: mapped.groupsGenerated,
    currentRound: mapped.currentRound,
    hasSchedule: mapped.hasSchedule,
    totalRounds: mapped.totalRounds,
  };
};

module.exports = {
  mapLeagueForUser,
  mapEventSummary,
};
