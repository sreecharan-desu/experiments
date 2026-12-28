const { resolveMaxParticipants, DEFAULT_MAX_PARTICIPANTS } = require("../constants/capacity");
const PARTNER_FORMATS = new Set(["fixed_partner_doubles", "rotary_doubles_mixer"]);

const supportsPartners = (eventFormat) => PARTNER_FORMATS.has(eventFormat);

const splitName = (user, fallbackUsername = "") => {
  const firstName = String(user?.firstName || "").trim();
  const lastName = String(user?.lastName || "").trim();
  if (firstName || lastName) {
    return { firstName: firstName || "—", lastName: lastName || "—" };
  }

  const full = String(user?.fullName || fallbackUsername || "").trim();
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "Unknown", lastName: "User" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "—" };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
};

const getMainRosterCount = (joinedUsers = []) => (
  joinedUsers.filter((member) => !member.isWaitlisted).length
);

const isConfirmedPair = (a, b) => (
  Boolean(a?.partnerUserId)
  && Boolean(b?.partnerUserId)
  && String(a.partnerUserId) === String(b.userId)
  && String(b.partnerUserId) === String(a.userId)
);

const countMutualPairs = (joinedUsers = []) => {
  const main = joinedUsers.filter((member) => !member.isWaitlisted);
  const seen = new Set();
  let pairs = 0;

  main.forEach((member) => {
    const id = String(member.userId);
    if (seen.has(id) || !member.partnerUserId) return;
    const partnerId = String(member.partnerUserId);
    const partner = main.find((entry) => String(entry.userId) === partnerId);
    if (partner && isConfirmedPair(member, partner)) {
      seen.add(id);
      seen.add(partnerId);
      pairs += 1;
    }
  });

  return pairs;
};

const PARTNER_NOT_CONFIRMED_NOTICE = "Not confirmed — please select another partner";

const clearPartnerRequest = (joinedUsers, userId) => {
  const id = String(userId);
  const member = joinedUsers.find((entry) => String(entry.userId) === id);
  if (member) member.partnerRequestUserId = null;

  (joinedUsers || []).forEach((entry) => {
    if (String(entry.partnerRequestUserId) === id) {
      entry.partnerRequestUserId = null;
    }
  });
};

const clearPartnerLink = (joinedUsers, userId) => {
  const id = String(userId);
  const member = joinedUsers.find((entry) => String(entry.userId) === id);
  if (!member) return;

  if (member.partnerUserId) {
    const partner = joinedUsers.find(
      (entry) => String(entry.userId) === String(member.partnerUserId),
    );
    if (partner && String(partner.partnerUserId) === id) {
      partner.partnerUserId = null;
      partner.partnerRequestUserId = null;
      partner.partnerNotice = null;
    }
  }

  member.partnerUserId = null;
  member.partnerNotice = null;
  clearPartnerRequest(joinedUsers, id);
};

const setMutualPartner = (joinedUsers, userId, partnerUserId) => {
  const id = String(userId);
  const partnerId = String(partnerUserId);
  const member = joinedUsers.find((entry) => String(entry.userId) === id);
  const partner = joinedUsers.find((entry) => String(entry.userId) === partnerId);

  if (!member || !partner) {
    throw new Error("Player not found on this event");
  }

  clearPartnerLink(joinedUsers, id);
  clearPartnerLink(joinedUsers, partnerId);

  member.partnerUserId = partner.userId;
  partner.partnerUserId = member.userId;
  member.partnerRequestUserId = null;
  partner.partnerRequestUserId = null;
  member.partnerNotice = null;
  partner.partnerNotice = null;
};

/** Send a partner request (does not confirm until the other player accepts). */
const requestPartner = (joinedUsers, userId, partnerUserId) => {
  const id = String(userId);
  const partnerId = String(partnerUserId);
  const member = joinedUsers.find((entry) => String(entry.userId) === id);
  const partner = joinedUsers.find((entry) => String(entry.userId) === partnerId);

  if (!member || !partner) {
    throw new Error("Player not found on this event");
  }

  // If the other person already requested me, accept immediately (mutual willingness)
  if (String(partner.partnerRequestUserId) === id) {
    setMutualPartner(joinedUsers, id, partnerId);
    return { status: "accepted" };
  }

  clearPartnerLink(joinedUsers, id);
  member.partnerRequestUserId = partner.userId;
  member.partnerNotice = null;
  return { status: "requested" };
};

const acceptPartnerRequest = (joinedUsers, userId, fromUserId) => {
  const id = String(userId);
  const fromId = String(fromUserId);
  const member = joinedUsers.find((entry) => String(entry.userId) === id);
  const requester = joinedUsers.find((entry) => String(entry.userId) === fromId);

  if (!member || !requester) {
    throw new Error("Player not found on this event");
  }

  if (String(requester.partnerRequestUserId) !== id) {
    throw new Error("No pending partner request from that player");
  }

  if (member.partnerUserId && String(member.partnerUserId) !== fromId) {
    throw new Error("You are already paired with someone else");
  }

  if (requester.partnerUserId && String(requester.partnerUserId) !== id) {
    throw new Error("That player is already paired with someone else");
  }

  // Choosing one person notifies everyone else to pick again
  (joinedUsers || []).forEach((entry) => {
    if (
      String(entry.userId) !== fromId
      && String(entry.partnerRequestUserId) === id
    ) {
      entry.partnerRequestUserId = null;
      entry.partnerNotice = PARTNER_NOT_CONFIRMED_NOTICE;
    }
  });

  setMutualPartner(joinedUsers, id, fromId);
};

const declinePartnerRequest = (joinedUsers, userId, fromUserId) => {
  const id = String(userId);
  const fromId = String(fromUserId);
  const requester = joinedUsers.find((entry) => String(entry.userId) === fromId);

  if (!requester || String(requester.partnerRequestUserId) !== id) {
    throw new Error("No pending partner request from that player");
  }

  requester.partnerRequestUserId = null;
  requester.partnerNotice = PARTNER_NOT_CONFIRMED_NOTICE;
};

const getMinPlayers = (leagueType) => (leagueType === "doubles" ? 4 : 2);

const promoteFromWaitlist = (joinedUsers = [], maxParticipants = DEFAULT_MAX_PARTICIPANTS) => {
  const slotsAvailable = maxParticipants - getMainRosterCount(joinedUsers);
  if (slotsAvailable <= 0) return;

  const waitlisted = joinedUsers
    .filter((member) => member.isWaitlisted)
    .sort((a, b) => new Date(a.joinedAt || 0) - new Date(b.joinedAt || 0));

  let promoted = 0;
  waitlisted.forEach((member) => {
    if (promoted >= slotsAvailable) return;
    member.isWaitlisted = false;
    promoted += 1;
  });
};

/**
 * Move unchecked main-roster players to waitlist (newest first) to free slots.
 * Clears partner links on demoted players.
 */
const demoteUncheckedMainToWaitlist = (joinedUsers = [], slotsNeeded = 1) => {
  const needed = Math.max(0, Number(slotsNeeded) || 0);
  if (needed <= 0) return [];

  const candidates = joinedUsers
    .filter((member) => !member.isWaitlisted && !member.checkedIn)
    .sort((a, b) => new Date(b.joinedAt || 0) - new Date(a.joinedAt || 0));

  const demoted = [];
  candidates.forEach((member) => {
    if (demoted.length >= needed) return;
    clearPartnerLink(joinedUsers, member.userId);
    clearPartnerRequest(joinedUsers, member.userId);
    member.isWaitlisted = true;
    member.checkedIn = false;
    demoted.push(member);
  });
  return demoted;
};

/**
 * Promote a waitlisted player onto main. If full, bumps unchecked main players down.
 * Returns { ok, demoted, error }.
 */
const promoteWaitlistedPlayer = (joinedUsers = [], userId, maxParticipants = DEFAULT_MAX_PARTICIPANTS) => {
  const member = joinedUsers.find((entry) => String(entry.userId) === String(userId));
  if (!member) return { ok: false, error: "Player not found on this event" };
  if (!member.isWaitlisted) return { ok: true, demoted: [], alreadyMain: true };

  const max = resolveMaxParticipants({ maxParticipants });
  let mainCount = getMainRosterCount(joinedUsers);
  let demoted = [];
  if (mainCount >= max) {
    demoted = demoteUncheckedMainToWaitlist(joinedUsers, mainCount - max + 1);
    mainCount = getMainRosterCount(joinedUsers);
    if (mainCount >= max) {
      return {
        ok: false,
        error: "Main roster is full and no unchecked players are available to replace",
        demoted,
      };
    }
  }

  member.isWaitlisted = false;
  return { ok: true, demoted, alreadyMain: false };
};

const autoPairRemainingPlayers = (joinedUsers, { groupingBasis = "score" } = {}) => {
  const main = joinedUsers.filter((member) => !member.isWaitlisted);

  // Drop one-sided / pending links before auto-pairing
  main.forEach((member) => {
    member.partnerRequestUserId = null;
    if (!member.partnerUserId) return;
    const partner = main.find((entry) => String(entry.userId) === String(member.partnerUserId));
    if (!partner || !isConfirmedPair(member, partner)) {
      member.partnerUserId = null;
    }
  });

  const unpaired = main.filter((member) => !member.partnerUserId);
  unpaired.sort((a, b) => {
    if (groupingBasis === "age") {
      return (b.age ?? 0) - (a.age ?? 0) || (b.rating ?? 0) - (a.rating ?? 0);
    }
    return (b.rating ?? 0) - (a.rating ?? 0);
  });

  for (let i = 0; i + 1 < unpaired.length; i += 2) {
    setMutualPartner(joinedUsers, unpaired[i].userId, unpaired[i + 1].userId);
  }
};

module.exports = {
  PARTNER_FORMATS,
  supportsPartners,
  splitName,
  getMainRosterCount,
  countMutualPairs,
  isConfirmedPair,
  clearPartnerRequest,
  clearPartnerLink,
  setMutualPartner,
  requestPartner,
  acceptPartnerRequest,
  declinePartnerRequest,
  getMinPlayers,
  promoteFromWaitlist,
  demoteUncheckedMainToWaitlist,
  promoteWaitlistedPlayer,
  autoPairRemainingPlayers,
  PARTNER_NOT_CONFIRMED_NOTICE,
};
