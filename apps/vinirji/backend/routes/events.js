const express = require("express");
const League = require("../models/League");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/requireAdmin");
const { isAdminEmail } = require("../constants/admin");
const { mapLeagueForUser, mapEventSummary } = require("../utils/leagueMapper");
const { syncLeagueStructure } = require("../services/leagueScheduler");
const {
  supportsPartners,
  splitName,
  getMainRosterCount,
  countMutualPairs,
  clearPartnerLink,
  setMutualPartner,
  requestPartner,
  acceptPartnerRequest,
  declinePartnerRequest,
  isConfirmedPair,
  clearPartnerRequest,
  getMinPlayers,
  promoteFromWaitlist,
  promoteWaitlistedPlayer,
  autoPairRemainingPlayers,
} = require("../utils/partnerUtils");
const {
  buildSchedulePayload,
  advanceRoundIfComplete,
} = require("../utils/matchSchedule");
const {
  parseSetScores,
  proposeScore,
  confirmProposal,
  rejectProposal,
  dismissProposal,
  listInboxItems,
  applyOfficialScore,
  sideForUser,
} = require("../utils/scoreProposal");
const { listScoreNotifications } = require("../utils/scoreNotifications");
const { getEventOptions } = require("../utils/eventOptions");
const { isScoringClosed, hasEventStarted, goLiveNow } = require("../utils/eventDisplay");
const { finalizeCheckInWindow } = require("../utils/checkInFinalize");
const { resolveMaxParticipants } = require("../constants/capacity");

const router = express.Router();

/** When check-in closes (event start), bump waitlist replacements and generate groups. */
const ensureCheckInFinalized = async (league) => {
  if (!league) return league;
  const result = await finalizeCheckInWindow(league);
  if (!result.applied) return league;
  return (await League.findById(league._id)) || league;
};

const getDisplayUsername = (user) => {
  if (!user) return "Unknown User";
  const fullName = String(user.fullName || "").trim();
  if (fullName) return fullName;
  return [user.firstName, user.middleName, user.lastName].filter(Boolean).join(" ").trim() || "Unknown User";
};

const resolveIsAdmin = (user) => user?.role === "admin" || isAdminEmail(user?.email);

const startOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const endOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
};

const getMonday = (ref = new Date()) => {
  const day = ref.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = startOfDay(new Date(ref));
  monday.setDate(ref.getDate() + mondayOffset);
  return monday;
};

const getTimeRange = (period, timeFilter) => {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monday = getMonday(now);

  if (period === "upcoming") {
    switch (timeFilter) {
      case "today":
        return { start: todayStart, end: todayEnd };
      case "next_2_weeks": {
        const end = endOfDay(new Date(now));
        end.setDate(end.getDate() + 14);
        return { start: todayStart, end };
      }
      case "next_month": {
        const end = endOfDay(new Date(now));
        end.setDate(end.getDate() + 30);
        return { start: todayStart, end };
      }
      case "all":
        return { start: todayStart, end: null };
      case "this_week":
      default: {
        const sunday = endOfDay(new Date(monday));
        sunday.setDate(monday.getDate() + 6);
        return { start: monday, end: sunday };
      }
    }
  }

  if (period === "past") {
    switch (timeFilter) {
      case "past_2_weeks": {
        const start = startOfDay(new Date(now));
        start.setDate(start.getDate() - 14);
        const end = endOfDay(new Date(now));
        end.setDate(end.getDate() - 1);
        return { start, end };
      }
      case "past_month": {
        const start = startOfDay(new Date(now));
        start.setDate(start.getDate() - 30);
        const end = endOfDay(new Date(now));
        end.setDate(end.getDate() - 1);
        return { start, end };
      }
      case "all":
        return { start: null, end: endOfDay(now) };
      case "past_week":
      default: {
        const lastMonday = new Date(monday);
        lastMonday.setDate(monday.getDate() - 7);
        const lastSunday = endOfDay(new Date(lastMonday));
        lastSunday.setDate(lastMonday.getDate() + 6);
        return { start: lastMonday, end: lastSunday };
      }
    }
  }

  return { start: null, end: null };
};

const getEventDate = (league) => league.eventDateTime || league.tournamentStartDate;

const filterLeagues = (leagues, { period, region, timeFilter }) => {
  const range = getTimeRange(period, timeFilter);
  const { isEventCompleted } = require("../utils/eventDisplay");

  return leagues.filter((league) => {
    const eventDate = getEventDate(league);
    if (!eventDate) return false;
    const eventMs = new Date(eventDate).getTime();
    if (Number.isNaN(eventMs)) return false;

    if (region && region !== "all" && league.region !== region) {
      return false;
    }

    if (period === "upcoming") {
      // Stay on Upcoming through the live session (start + duration), not just until start
      if (isEventCompleted(league)) return false;
      if (range.start && eventDate < range.start) return false;
      if (range.end && eventDate > range.end) return false;
      return true;
    }

    if (period === "past") {
      if (!isEventCompleted(league)) return false;
      if (range.start && eventDate < range.start) return false;
      if (range.end && eventDate > range.end) return false;
      return true;
    }

    return true;
  });
};

const saveLeagueWithStructure = async (league) => {
  await syncLeagueStructure(league, User);
  await league.save();
  return league;
};

const mapEventResponse = (league, user, extra = {}) => {
  const isAdmin = resolveIsAdmin(user);
  return { ...mapEventSummary(league, user._id, { isAdmin }), ...extra };
};

const hasCompletedScores = (league) => (
  Array.isArray(league.matches)
  && league.matches.some((match) => match.status === "completed")
);

/** Keep main roster at or under capacity; earliest joiners stay on main. */
const reconcileRosterCapacity = (league) => {
  const { getEventOptions } = require("../utils/eventOptions");
  const options = getEventOptions(league);
  const maxParticipants = resolveMaxParticipants(league);
  const members = [...(league.joinedUsers || [])].sort(
    (a, b) => new Date(a.joinedAt || 0) - new Date(b.joinedAt || 0),
  );

  let mainCount = 0;
  members.forEach((member) => {
    if (league.groupsGenerated) {
      if (!member.isWaitlisted) {
        mainCount += 1;
        if (mainCount > maxParticipants) {
          if (options.waitingListAtCapacity) member.isWaitlisted = true;
        }
      }
      return;
    }

    if (mainCount < maxParticipants) {
      member.isWaitlisted = false;
      mainCount += 1;
    } else if (options.waitingListAtCapacity) {
      member.isWaitlisted = true;
    }
  });
};

const buildParticipantRow = (member, user, memberById) => {
  const name = member.username || getDisplayUsername(user);
  const { firstName, lastName } = splitName(user, name);
  let partner = null;
  let outgoingRequest = null;
  const incomingRequests = [];

  if (member.partnerUserId) {
    const partnerMember = memberById.get(String(member.partnerUserId));
    if (partnerMember && isConfirmedPair(member, partnerMember)) {
      partner = {
        userId: partnerMember.userId,
        name: partnerMember.username,
        rating: partnerMember.rating ?? null,
        confirmed: true,
      };
    }
  }

  if (!partner && member.partnerRequestUserId) {
    const requested = memberById.get(String(member.partnerRequestUserId));
    if (requested) {
      outgoingRequest = {
        userId: requested.userId,
        name: requested.username,
        rating: requested.rating ?? null,
      };
    }
  }

  // All pending requests targeting this member (they decide who to accept)
  if (!partner) {
    for (const [, other] of memberById) {
      if (
        String(other.partnerRequestUserId) === String(member.userId)
        && !other.partnerUserId
      ) {
        incomingRequests.push({
          userId: other.userId,
          name: other.username,
          rating: other.rating ?? null,
        });
      }
    }
    incomingRequests.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  }

  return {
    userId: member.userId,
    firstName: member.firstName || firstName,
    lastName: member.lastName || lastName,
    name,
    playerId: member.playerId ?? user?.playerId ?? null,
    rating: member.rating ?? user?.rating ?? null,
    region: user?.region ?? null,
    gender: user?.gender || null,
    age: user?.age ?? null,
    city: user?.city || null,
    checkedIn: Boolean(member.checkedIn),
    isWaitlisted: Boolean(member.isWaitlisted),
    partner,
    outgoingRequest,
    incomingRequests,
    partnerNotice: member.partnerNotice || null,
  };
};

const getEligiblePartners = (league, currentUserId) => {
  const me = (league.joinedUsers || []).find(
    (entry) => String(entry.userId) === String(currentUserId),
  );

  return (league.joinedUsers || []).filter((member) => {
    if (String(member.userId) === String(currentUserId)) return false;
    if (me && Boolean(member.isWaitlisted) !== Boolean(me.isWaitlisted)) return false;

    // Already confirmed with someone else
    if (member.partnerUserId) {
      const theirPartner = (league.joinedUsers || []).find(
        (entry) => String(entry.userId) === String(member.partnerUserId),
      );
      if (theirPartner && isConfirmedPair(member, theirPartner)) {
        return String(member.partnerUserId) === String(currentUserId);
      }
    }

    return true;
  });
};

// @route   GET /api/events/inbox/scores
// @desc    Pending score confirmations for the signed-in player
// @access  Private
router.get("/inbox/scores", protect, async (req, res) => {
  try {
    const leagues = await League.find({
      "matches.scoreProposal.status": { $in: ["pending", "rejected"] },
    }).select("leagueName matches status eventDateTime tournamentStartDate tournamentEndDate durationMinutes");
    const isAdmin = resolveIsAdmin(req.user);
    res.status(200).json({
      success: true,
      items: listInboxItems(leagues, req.user._id, { isAdmin }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to load score messages",
    });
  }
});

// @route   GET /api/events/inbox/notifications
// @desc    Today's score activity feed for the signed-in player
// @access  Private
router.get("/inbox/notifications", protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 15;

    const leagues = await League.find({
      $or: [
        { "joinedUsers.userId": userId },
        { "matches.homePlayers.userId": userId },
        { "matches.awayPlayers.userId": userId },
      ],
    }).select("leagueName matches status eventDateTime tournamentStartDate tournamentEndDate durationMinutes");

    const payload = listScoreNotifications(leagues, userId, { page, limit });
    res.status(200).json({ success: true, ...payload });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to load notifications",
    });
  }
});

// @route   GET /api/events/meta
// @desc    Event UI metadata (formats, regions, filters)
// @access  Private
router.get("/meta", protect, (req, res) => {
  const { getEventFormatOptions } = require("../constants/eventFormats");
  const { REGION_OPTIONS } = require("../constants/regions");
  const { UPCOMING_TIME_FILTERS, PAST_TIME_FILTERS } = require("../constants/timeFilters");

  res.status(200).json({
    success: true,
    eventFormats: getEventFormatOptions(),
    regions: REGION_OPTIONS,
    upcomingTimeFilters: UPCOMING_TIME_FILTERS,
    pastTimeFilters: PAST_TIME_FILTERS,
    eventOptions: [
      { key: "publicSignup", label: "This event is public and anyone can sign up", type: "signupMode", default: true },
      { key: "organizerDirect", label: "Players must register with organizer directly", type: "signupMode", default: false },
      { key: "autoOpenCheckIn", label: "Automatically open check-in 10 minutes before event starts", type: "boolean", default: true },
      { key: "waitingListAtCapacity", label: "Players that sign up when event is at capacity are placed on the waiting list", type: "boolean", default: true },
      { key: "unrated", label: "All games in this event will be unrated", type: "boolean", default: false },
      { key: "fullyMixedMixer", label: "Fully mixed mixer (matchups ignore ratings, anyone can be paired with anyone)", type: "boolean", default: false },
    ],
  });
});

// @route   PATCH /api/events/:eventId/options
// @desc    Update event operational options (admin)
// @access  Private (admin)
router.patch("/:eventId/options", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const { normalizeEventOptions, getEventOptions } = require("../utils/eventOptions");
    const current = getEventOptions(league);
    const next = normalizeEventOptions({
      ...current,
      ...(req.body || {}),
      ...(req.body?.options || {}),
    });
    league.options = next;
    await league.save();

    res.status(200).json({
      success: true,
      message: "Event options updated",
      options: next,
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update event options",
    });
  }
});

// @desc    Most recent event by format (admin clone prefill)
// @access  Private (admin)
router.get("/recent", protect, requireAdmin, async (req, res) => {
  try {
    const eventFormat = String(req.query.format || "").trim();
    const query = eventFormat ? { eventFormat } : {};
    const league = await League.findOne(query).sort({ createdAt: -1 });

    if (!league) {
      return res.status(200).json({ success: true, event: null });
    }

    res.status(200).json({
      success: true,
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch recent event",
    });
  }
});

// @route   GET /api/events
// @desc    List events (upcoming/past with filters)
// @access  Private
router.get("/", protect, async (req, res) => {
  try {
    const period = String(req.query.period || "upcoming").toLowerCase();
    const region = String(req.query.region || "all").toLowerCase();
    const defaultTime = period === "past" ? "all" : "this_week";
    const timeFilter = String(req.query.time || defaultTime).toLowerCase();

    const leagues = await League.find({}).sort({ eventDateTime: period === "past" ? -1 : 1 });
    const filtered = filterLeagues(leagues, { period, region, timeFilter });
    const isAdmin = resolveIsAdmin(req.user);

    const events = [];
    for (const league of filtered) {
      const fresh = await ensureCheckInFinalized(league);
      events.push(mapEventSummary(fresh, req.user._id, { isAdmin }));
    }

    res.status(200).json({
      success: true,
      events,
      ladders: events,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch events",
    });
  }
});

// @route   GET /api/events/:eventId
// @desc    Get single event detail
// @access  Private
router.get("/:eventId", protect, async (req, res) => {
  try {
    let league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    league = await ensureCheckInFinalized(league);
    const isAdmin = resolveIsAdmin(req.user);
    const mapped = mapLeagueForUser(league, req.user._id, { isAdmin });
    res.status(200).json({
      success: true,
      event: mapped,
      ladder: mapped,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch event",
    });
  }
});

// @route   GET /api/events/:eventId/participants
// @desc    Participants sorted alphabetically with profile details
// @access  Private
router.get("/:eventId/participants", protect, async (req, res) => {
  try {
    let league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    league = await ensureCheckInFinalized(league);

    const mainCount = getMainRosterCount(league.joinedUsers);
    const teamsCheckedIn = Math.floor(
      (league.joinedUsers || []).filter((member) => member.checkedIn && !member.isWaitlisted).length
      / (league.playersPerTeam || (league.type === "doubles" ? 2 : 1)),
    );

    // Roster is visible to all signed-in users; partner/edit actions remain gated in the UI.
    const userIds = (league.joinedUsers || []).map((member) => member.userId);
    const userDocs = userIds.length
      ? await User.find({ _id: { $in: userIds } })
        .select("fullName firstName middleName lastName gender age region city experience rating playerId")
        .lean()
      : [];
    const userById = new Map(userDocs.map((user) => [String(user._id), user]));

    const memberById = new Map((league.joinedUsers || []).map((member) => [String(member.userId), member]));
    const rows = (league.joinedUsers || [])
      .map((member) => buildParticipantRow(member, userById.get(String(member.userId)), memberById))
      .sort((a, b) => {
        const byLast = a.lastName.localeCompare(b.lastName, undefined, { sensitivity: "base" });
        if (byLast !== 0) return byLast;
        return a.firstName.localeCompare(b.firstName, undefined, { sensitivity: "base" });
      });

    const main = rows.filter((row) => !row.isWaitlisted);
    const waitlist = rows.filter((row) => row.isWaitlisted);

    const currentMember = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(req.user._id),
    );
    const eligiblePartners = getEligiblePartners(league, req.user._id)
      .filter((member) => (
        !currentMember
        || Boolean(member.isWaitlisted) === Boolean(currentMember.isWaitlisted)
      ))
      .map((member) => ({
        userId: member.userId,
        name: member.username,
        rating: member.rating ?? null,
      }));

    res.status(200).json({
      success: true,
      canViewRoster: true,
      joinedCount: main.length,
      waitlistCount: waitlist.length,
      maxParticipants: resolveMaxParticipants(league),
      teamsCheckedIn,
      main,
      waitlist,
      participants: rows,
      eligiblePartners,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch participants",
    });
  }
});

// @route   POST /api/events/:eventId/register
// @desc    Register for an event
// @access  Private
router.post("/:eventId/register", protect, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (league.registrationStatus === "closed") {
      return res.status(400).json({ success: false, message: "Registration is closed" });
    }

    const { getEventOptions, assertPublicSelfSignupAllowed, assertWaitlistAllowed } = require("../utils/eventOptions");
    const signupGate = assertPublicSelfSignupAllowed(league);
    if (!signupGate.ok) {
      return res.status(signupGate.status).json({
        success: false,
        message: signupGate.message,
      });
    }
    const eventOptions = signupGate.options;

    const { isSignupLocked, isOutsideRegistrationWindow } = require("../utils/eventDisplay");
    const registrationWindow = isOutsideRegistrationWindow(league);
    if (registrationWindow === "not_open") {
      return res.status(400).json({
        success: false,
        message: "Registration has not opened yet",
      });
    }
    if (registrationWindow === "closed") {
      return res.status(400).json({
        success: false,
        message: "Registration period has ended",
      });
    }
    if (isSignupLocked(league)) {
      return res.status(400).json({
        success: false,
        message: eventOptions.autoOpenCheckIn
          ? "Sign-up closed once check-in opened (10 minutes before start)"
          : "Sign-up is closed for this event",
      });
    }

    const alreadyJoined = Array.isArray(league.joinedUsers)
      && league.joinedUsers.some((member) => String(member.userId) === String(req.user._id));

    if (alreadyJoined) {
      return res.status(200).json({
        success: true,
        message: "Already registered",
        event: mapEventResponse(league, req.user),
      });
    }

    const maxParticipants = resolveMaxParticipants(league);
    const mainCount = getMainRosterCount(league.joinedUsers);
    const atCapacity = Boolean(league.groupsGenerated) || mainCount >= maxParticipants;
    const waitlistGate = assertWaitlistAllowed(league, atCapacity);
    if (!waitlistGate.ok) {
      return res.status(waitlistGate.status).json({
        success: false,
        message: waitlistGate.message,
      });
    }
    // After groups/matches exist, new signups always go to the waiting list
    // so they are not silently added to a locked draw.
    const isWaitlisted = atCapacity;
    const { firstName, lastName } = splitName(req.user, getDisplayUsername(req.user));

    league.joinedUsers.push({
      userId: req.user._id,
      username: getDisplayUsername(req.user),
      email: String(req.user.email || "").toLowerCase(),
      playerId: req.user.playerId ?? null,
      rating: req.user.rating ?? null,
      checkedIn: false,
      isWaitlisted,
      firstName,
      lastName,
      partnerUserId: null,
      joinedAt: new Date(),
    });

    reconcileRosterCapacity(league);
    league.status = "open";
    await league.save();

    const savedMember = (league.joinedUsers || []).find(
      (member) => String(member.userId) === String(req.user._id),
    );
    const waitlisted = Boolean(savedMember?.isWaitlisted);

    res.status(200).json({
      success: true,
      waitlisted,
      message: waitlisted
        ? "The event is already at capacity so you have been added to the waiting list."
        : "Registered successfully",
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to register",
    });
  }
});

// @route   POST /api/events/:eventId/withdraw
// @desc    Withdraw from an event
// @access  Private
router.post("/:eventId/withdraw", protect, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (league.registrationStatus === "closed") {
      return res.status(400).json({ success: false, message: "Cannot withdraw after registration closes" });
    }

    const { isWithdrawLocked } = require("../utils/eventDisplay");
    if (isWithdrawLocked(league)) {
      return res.status(400).json({
        success: false,
        message: "Withdraw closed after the event has started",
      });
    }

    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(req.user._id),
    );
    if (!member) {
      return res.status(400).json({ success: false, message: "You are not registered for this event" });
    }

    // Main-roster players cannot leave after the draw is generated
    if (league.groupsGenerated && !member.isWaitlisted) {
      return res.status(400).json({
        success: false,
        message: "Cannot withdraw after matches have been generated. Ask an admin to remove you.",
      });
    }

    const wasMainRoster = !member.isWaitlisted;
    clearPartnerLink(league.joinedUsers, req.user._id);

    league.joinedUsers = (league.joinedUsers || []).filter(
      (entry) => String(entry.userId) !== String(req.user._id),
    );

    if (wasMainRoster) {
      const { getEventOptions } = require("../utils/eventOptions");
      if (getEventOptions(league).waitingListAtCapacity) {
        promoteFromWaitlist(league.joinedUsers, resolveMaxParticipants(league));
      }
    }

    await league.save();

    res.status(200).json({
      success: true,
      message: "Withdrawn successfully",
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to withdraw",
    });
  }
});

// @route   DELETE /api/events/:eventId/participants/:userId
// @desc    Admin removes a player from an event; waitlist promotes if a main spot opens
// @access  Private (admin)
router.delete("/:eventId/participants/:userId", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const targetId = String(req.params.userId);
    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === targetId,
    );

    if (!member) {
      return res.status(404).json({ success: false, message: "Player not found on this event" });
    }

    const wasMainRoster = !member.isWaitlisted;
    clearPartnerLink(league.joinedUsers, targetId);

    league.joinedUsers = (league.joinedUsers || []).filter(
      (entry) => String(entry.userId) !== targetId,
    );

    if (wasMainRoster) {
      const { getEventOptions } = require("../utils/eventOptions");
      if (getEventOptions(league).waitingListAtCapacity) {
        promoteFromWaitlist(league.joinedUsers, resolveMaxParticipants(league));
      }
      // Rebuild draw only when no scores have been entered yet
      if (league.groupsGenerated && !hasCompletedScores(league)) {
        await saveLeagueWithStructure(league);
        return res.status(200).json({
          success: true,
          message: "Player removed and schedule regenerated",
          event: mapEventResponse(league, req.user),
        });
      }
    }

    await league.save();

    res.status(200).json({
      success: true,
      message: "Player removed from event",
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to remove player",
    });
  }
});

// @route   POST /api/events/:eventId/participants/:userId/promote
// @desc    Admin promotes a waitlisted player onto the main roster
// @access  Private (admin)
router.post("/:eventId/participants/:userId/promote", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const { getEventOptions } = require("../utils/eventOptions");
    if (!getEventOptions(league).waitingListAtCapacity) {
      return res.status(400).json({
        success: false,
        message: "Waiting list is disabled for this event",
      });
    }

    const targetId = String(req.params.userId);
    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === targetId,
    );
    if (!member) {
      return res.status(404).json({ success: false, message: "Player not found on this event" });
    }
    if (!member.isWaitlisted) {
      return res.status(400).json({ success: false, message: "Player is already on the main roster" });
    }

    const maxParticipants = resolveMaxParticipants(league);
    const result = promoteWaitlistedPlayer(league.joinedUsers, targetId, maxParticipants);
    if (!result.ok) {
      return res.status(400).json({
        success: false,
        message: result.error || "Unable to promote player",
      });
    }
    member.checkedIn = false;

    const demotedCount = (result.demoted || []).length;
    const promoteMessage = demotedCount
      ? `Player promoted to main roster (${demotedCount} unchecked player${demotedCount === 1 ? "" : "s"} moved to waitlist)`
      : "Player promoted to main roster";

    if (league.groupsGenerated && !hasCompletedScores(league)) {
      await saveLeagueWithStructure(league);
      return res.status(200).json({
        success: true,
        message: `${promoteMessage} and schedule regenerated`,
        event: mapEventResponse(league, req.user),
      });
    }

    await league.save();
    res.status(200).json({
      success: true,
      message: promoteMessage,
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to promote player",
    });
  }
});

// @route   POST /api/events/:eventId/participants/:userId/check-in
// @desc    Admin marks (or clears) a player's check-in / arrival
// @access  Private (admin)
router.post("/:eventId/participants/:userId/check-in", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(req.params.userId),
    );
    if (!member) {
      return res.status(404).json({ success: false, message: "Player not found on this event" });
    }

    const next = req.body?.checkedIn;
    const shouldCheckIn = typeof next === "boolean" ? next : true;

    if (member.isWaitlisted) {
      // Waitlist check-in marks replacement readiness; roster swap happens when check-in closes.
      member.checkedIn = shouldCheckIn;
      await league.save();
      return res.status(200).json({
        success: true,
        message: member.checkedIn
          ? "Waitlisted player checked in — ready as a replacement"
          : "Waitlisted player check-in cleared",
        event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
      });
    }

    member.checkedIn = shouldCheckIn;
    await league.save();

    res.status(200).json({
      success: true,
      message: member.checkedIn ? "Player checked in" : "Player check-in cleared",
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update check-in",
    });
  }
});

// @route   POST /api/events/:eventId/participants/:userId/partner
// @desc    Admin assigns a partner for a player (instant mutual confirm)
// @access  Private (admin)
router.post("/:eventId/participants/:userId/partner", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (!supportsPartners(league.eventFormat)) {
      return res.status(400).json({
        success: false,
        message: "This event format does not support partner selection",
      });
    }

    const { isEventCompleted } = require("../utils/eventDisplay");
    if (isEventCompleted(league)) {
      return res.status(400).json({
        success: false,
        message: "Partner changes are closed for this event",
      });
    }

    const targetId = String(req.params.userId);
    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === targetId,
    );
    if (!member) {
      return res.status(404).json({ success: false, message: "Player not found on this event" });
    }

    let partnerUserId = req.body?.partnerUserId;
    if (req.body?.random) {
      const eligible = getEligiblePartners(league, targetId)
        .filter((entry) => !entry.partnerUserId || String(entry.partnerUserId) === targetId);
      if (!eligible.length) {
        return res.status(400).json({ success: false, message: "No eligible partners available" });
      }
      partnerUserId = eligible[Math.floor(Math.random() * eligible.length)].userId;
    }

    if (!partnerUserId) {
      return res.status(400).json({ success: false, message: "Partner is required" });
    }
    if (String(partnerUserId) === targetId) {
      return res.status(400).json({ success: false, message: "Cannot partner a player with themselves" });
    }

    const partner = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(partnerUserId),
    );
    if (!partner) {
      return res.status(400).json({ success: false, message: "Partner is not registered for this event" });
    }
    if (Boolean(partner.isWaitlisted) !== Boolean(member.isWaitlisted)) {
      return res.status(400).json({
        success: false,
        message: "Partners must both be on the main roster or both on the waiting list",
      });
    }

    if (partner.partnerUserId) {
      const theirPartner = (league.joinedUsers || []).find(
        (entry) => String(entry.userId) === String(partner.partnerUserId),
      );
      if (
        theirPartner
        && isConfirmedPair(partner, theirPartner)
        && String(partner.partnerUserId) !== targetId
      ) {
        return res.status(400).json({
          success: false,
          message: "That player is already paired with someone else",
        });
      }
    }

    try {
      setMutualPartner(league.joinedUsers, targetId, partnerUserId);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    await league.save();
    res.status(200).json({
      success: true,
      message: "Partner assigned",
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to assign partner",
    });
  }
});

// @route   DELETE /api/events/:eventId/participants/:userId/partner
// @desc    Admin clears a player's partner
// @access  Private (admin)
router.delete("/:eventId/participants/:userId/partner", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const { isEventCompleted } = require("../utils/eventDisplay");
    if (isEventCompleted(league)) {
      return res.status(400).json({
        success: false,
        message: "Partner changes are closed for this event",
      });
    }

    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(req.params.userId),
    );
    if (!member) {
      return res.status(404).json({ success: false, message: "Player not found on this event" });
    }

    clearPartnerLink(league.joinedUsers, req.params.userId);
    clearPartnerRequest(league.joinedUsers, req.params.userId);
    await league.save();

    res.status(200).json({
      success: true,
      message: "Partner cleared",
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to clear partner",
    });
  }
});

// @route   POST /api/events/:eventId/check-in
// @desc    Check in to a registered event
// @access  Private
router.post("/:eventId/check-in", protect, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(req.user._id),
    );

    if (!member) {
      return res.status(400).json({ success: false, message: "Register before checking in" });
    }

    const { isCheckInOpen } = require("../utils/eventDisplay");
    const { getEventOptions } = require("../utils/eventOptions");
    const eventOptions = getEventOptions(league);
    if (!isCheckInOpen(league)) {
      return res.status(400).json({
        success: false,
        message: eventOptions.autoOpenCheckIn
          ? "Check-in opens 10 minutes before the event start time"
          : "Automatic check-in is disabled for this event",
      });
    }

    // Waitlisted players may check in to signal availability as replacements.
    member.checkedIn = true;
    await league.save();

    res.status(200).json({
      success: true,
      message: member.isWaitlisted
        ? "Checked in on the waitlist — ready as a replacement"
        : "Checked in successfully",
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to check in",
    });
  }
});

// @route   POST /api/events/:eventId/partner
// @desc    Request / accept / decline a partner (consent required)
// @access  Private
router.post("/:eventId/partner", protect, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (!supportsPartners(league.eventFormat)) {
      return res.status(400).json({ success: false, message: "This event format does not support partner selection" });
    }

    if (league.registrationStatus === "closed") {
      return res.status(400).json({ success: false, message: "Registration is closed" });
    }

    const { hasEventStarted } = require("../utils/eventDisplay");
    if (hasEventStarted(league)) {
      return res.status(400).json({
        success: false,
        message: "Partner selection is closed for this event",
      });
    }

    if (league.groupsGenerated) {
      return res.status(400).json({
        success: false,
        message: "Partners are locked after matches have been generated",
      });
    }

    const member = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(req.user._id),
    );
    if (!member) {
      return res.status(400).json({ success: false, message: "Register before selecting a partner" });
    }

    const action = String(req.body?.action || "").toLowerCase();

    if (action === "accept" || action === "decline") {
      const fromUserId = req.body?.fromUserId;
      if (!fromUserId) {
        return res.status(400).json({ success: false, message: "fromUserId is required" });
      }

      try {
        if (action === "accept") {
          acceptPartnerRequest(league.joinedUsers, req.user._id, fromUserId);
        } else {
          declinePartnerRequest(league.joinedUsers, req.user._id, fromUserId);
        }
      } catch (err) {
        return res.status(400).json({ success: false, message: err.message });
      }

      await league.save();
      return res.status(200).json({
        success: true,
        message: action === "accept" ? "Partner request accepted" : "Partner request declined",
        event: mapEventResponse(league, req.user),
      });
    }

    let partnerUserId = req.body?.partnerUserId;

    if (req.body?.random) {
      const eligible = getEligiblePartners(league, req.user._id)
        .filter((entry) => !entry.partnerUserId || String(entry.partnerUserId) === String(req.user._id));
      if (!eligible.length) {
        return res.status(400).json({ success: false, message: "No eligible partners available" });
      }
      const pick = eligible[Math.floor(Math.random() * eligible.length)];
      partnerUserId = pick.userId;
    }

    if (!partnerUserId) {
      return res.status(400).json({ success: false, message: "Partner is required" });
    }

    if (String(partnerUserId) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Cannot partner with yourself" });
    }

    const partner = (league.joinedUsers || []).find(
      (entry) => String(entry.userId) === String(partnerUserId),
    );
    if (!partner) {
      return res.status(400).json({ success: false, message: "Partner is not registered for this event" });
    }

    if (Boolean(partner.isWaitlisted) !== Boolean(member.isWaitlisted)) {
      return res.status(400).json({
        success: false,
        message: "Partners must both be on the main roster or both on the waiting list",
      });
    }

    if (partner.partnerUserId) {
      const theirPartner = (league.joinedUsers || []).find(
        (entry) => String(entry.userId) === String(partner.partnerUserId),
      );
      if (
        theirPartner
        && isConfirmedPair(partner, theirPartner)
        && String(partner.partnerUserId) !== String(req.user._id)
      ) {
        return res.status(400).json({ success: false, message: "Partner is already paired with someone else" });
      }
    }

    let result;
    try {
      result = requestPartner(league.joinedUsers, req.user._id, partnerUserId);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    await league.save();

    res.status(200).json({
      success: true,
      status: result.status,
      message: result.status === "accepted"
        ? "Partner confirmed — they had already requested you"
        : "Partner request sent — waiting for them to accept",
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update partner",
    });
  }
});

// @route   DELETE /api/events/:eventId/partner
// @desc    Clear confirmed partner or cancel outgoing request
// @access  Private
router.delete("/:eventId/partner", protect, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (league.registrationStatus === "closed") {
      return res.status(400).json({ success: false, message: "Registration is closed" });
    }

    const { hasEventStarted } = require("../utils/eventDisplay");
    if (hasEventStarted(league)) {
      return res.status(400).json({
        success: false,
        message: "Partner selection is closed for this event",
      });
    }

    if (league.groupsGenerated) {
      return res.status(400).json({
        success: false,
        message: "Partners are locked after matches have been generated",
      });
    }

    clearPartnerLink(league.joinedUsers, req.user._id);
    await league.save();

    res.status(200).json({
      success: true,
      message: "Partner selection cleared",
      event: mapEventResponse(league, req.user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to clear partner",
    });
  }
});

// @route   GET /api/events/:eventId/schedule
// @desc    Round schedule payload for match display
// @access  Private
router.get("/:eventId/schedule", protect, async (req, res) => {
  try {
    let league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    league = await ensureCheckInFinalized(league);

    if (!league.groupsGenerated) {
      return res.status(400).json({ success: false, message: "Matches have not been generated yet" });
    }

    const isAdmin = resolveIsAdmin(req.user);
    const schedule = buildSchedulePayload(
      league,
      req.query.round,
      req.user._id,
      isAdmin,
    );

    res.status(200).json({ success: true, schedule });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch schedule",
    });
  }
});

const scoreJson = (res, league, user, isAdmin, message) => {
  res.status(200).json({
    success: true,
    message,
    event: mapLeagueForUser(league, user._id, { isAdmin }),
    schedule: buildSchedulePayload(league, league.currentRound, user._id, isAdmin),
  });
};

const loadMatchForScoring = async (req, res) => {
  const league = await League.findById(req.params.eventId);
  if (!league) {
    res.status(404).json({ success: false, message: "Event not found" });
    return null;
  }
  const match = (league.matches || []).find((entry) => entry.matchKey === req.params.matchKey);
  if (!match) {
    res.status(404).json({ success: false, message: "Match not found" });
    return null;
  }
  if (match.eventRound !== league.currentRound && !resolveIsAdmin(req.user)) {
    res.status(400).json({ success: false, message: "Scores can only be entered for the current round" });
    return null;
  }
  const isAdmin = resolveIsAdmin(req.user);
  if (!hasEventStarted(league)) {
    res.status(400).json({
      success: false,
      message: "Scoring opens when the event starts",
      scoringNotOpenYet: true,
    });
    return null;
  }
  if (isScoringClosed(league) && !isAdmin) {
    res.status(400).json({
      success: false,
      message: "Scoring closed after the event ended",
    });
    return null;
  }
  return { league, match, isAdmin };
};

// @route   POST /api/events/:eventId/matches/:matchKey/score
// @desc    Anyone (including admin) proposes a score; only match players confirm
// @access  Private
router.post("/:eventId/matches/:matchKey/score", protect, async (req, res) => {
  try {
    const loaded = await loadMatchForScoring(req, res);
    if (!loaded) return;
    const { league, match, isAdmin } = loaded;

    if (match.status === "completed" && !isAdmin) {
      return res.status(400).json({ success: false, message: "This match is already confirmed by both teams" });
    }

    const parsed = parseSetScores(req.body);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    if (isAdmin) {
      applyOfficialScore(match, parsed.homeSets, parsed.awaySets, {
        unrated: Boolean(getEventOptions(league).unrated),
      });
      advanceRoundIfComplete(league);
      await league.save();
      return scoreJson(res, league, req.user, isAdmin, "Score saved by admin");
    }

    if (!sideForUser(match, req.user._id)) {
      return res.status(400).json({
        success: false,
        message: "Only players in this match can enter scores",
      });
    }

    const finalized = proposeScore(match, req.user._id, parsed.homeSets, parsed.awaySets);
    if (finalized) advanceRoundIfComplete(league);
    await league.save();
    return scoreJson(
      res,
      league,
      req.user,
      isAdmin,
      finalized
        ? "Score confirmed by both teams"
        : "Score sent. Players in the match need to confirm — admin cannot finalize.",
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit score",
    });
  }
});

router.post("/:eventId/matches/:matchKey/score/confirm", protect, async (req, res) => {
  try {
    const loaded = await loadMatchForScoring(req, res);
    if (!loaded) return;
    const { league, match, isAdmin } = loaded;
    const result = confirmProposal(match, req.user._id, {
      unrated: Boolean(getEventOptions(league).unrated),
    });
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    if (result.finalized) advanceRoundIfComplete(league);
    await league.save();
    return scoreJson(
      res,
      league,
      req.user,
      isAdmin,
      result.finalized ? "Score confirmed" : "Your team confirmed. Waiting on the other team.",
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to confirm score",
    });
  }
});

router.post("/:eventId/matches/:matchKey/score/reject", protect, async (req, res) => {
  try {
    const loaded = await loadMatchForScoring(req, res);
    if (!loaded) return;
    const { league, match, isAdmin } = loaded;
    const result = rejectProposal(match, req.user._id);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    await league.save();
    return scoreJson(res, league, req.user, isAdmin, "Revision requested. Enter a new score.");
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to reject score",
    });
  }
});

router.post("/:eventId/matches/:matchKey/score/dismiss", protect, async (req, res) => {
  try {
    const loaded = await loadMatchForScoring(req, res);
    if (!loaded) return;
    const { league, match, isAdmin } = loaded;
    const result = dismissProposal(match, req.user._id);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    await league.save();
    return scoreJson(res, league, req.user, isAdmin, "Score notice ignored");
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to ignore score notice",
    });
  }
});

// @route   POST /api/events/:eventId/dev/shift-start
// @desc    Dev-only: shift event start/end by N minutes (admin)
// @access  Private (admin, non-production)
router.post("/:eventId/dev/shift-start", protect, requireAdmin, async (req, res) => {
  try {
    if (process.env.NODE_ENV === "production") {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    const minutes = Number(req.body?.minutes);
    if (!Number.isFinite(minutes) || minutes === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide a non-zero minutes value (e.g. 5 or -5)",
      });
    }

    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const deltaMs = minutes * 60 * 1000;
    const shiftDate = (value) => {
      if (!value) return value;
      const ms = new Date(value).getTime();
      if (Number.isNaN(ms)) return value;
      return new Date(ms + deltaMs);
    };

    const currentStart = league.eventDateTime || league.tournamentStartDate || new Date();
    league.eventDateTime = shiftDate(currentStart);
    league.tournamentStartDate = shiftDate(league.tournamentStartDate || currentStart);
    if (league.tournamentEndDate) {
      league.tournamentEndDate = shiftDate(league.tournamentEndDate);
    } else {
      const durationMin = Number(league.durationMinutes) || 60;
      league.tournamentEndDate = new Date(
        new Date(league.eventDateTime).getTime() + Math.max(durationMin, 60) * 60 * 1000,
      );
    }

    // If start moves into the future and schedule has no scores yet, reopen check-in flow
    const startInFuture = new Date(league.eventDateTime).getTime() > Date.now();
    if (startInFuture && !hasCompletedScores(league)) {
      league.registrationStatus = "open";
      if (!league.registrationEndDate || new Date(league.registrationEndDate) <= new Date()) {
        league.registrationEndDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      }
      if (league.groupsGenerated) {
        league.groupsGenerated = false;
        league.groups = [];
        league.teams = [];
        league.matches = [];
        league.waitlistedPlayers = [];
        league.structureMeta = null;
        league.currentRound = 1;
        league.status = "open";
      }
    }

    await league.save();

    res.status(200).json({
      success: true,
      message: `Event start shifted by ${minutes > 0 ? "+" : ""}${minutes} min`,
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to shift event start",
    });
  }
});

// @route   POST /api/events/:eventId/go-live
// @desc    Admin starts the event now so scoring can begin (shifts start/end timings)
// @access  Private (admin)
router.post("/:eventId/go-live", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    if (!league.groupsGenerated) {
      return res.status(400).json({
        success: false,
        message: "Generate groups before starting the event",
      });
    }
    if (isScoringClosed(league) || String(league.status || "").toLowerCase() === "completed") {
      return res.status(400).json({
        success: false,
        message: "This event is already completed",
      });
    }

    if (hasEventStarted(league)) {
      return res.status(200).json({
        success: true,
        message: "Event is already live",
        event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
        schedule: buildSchedulePayload(league, league.currentRound, req.user._id, true),
      });
    }

    const timing = goLiveNow(league);
    await league.save();

    return res.status(200).json({
      success: true,
      message: "Event is live — scoring is open",
      timing: {
        start: timing.start,
        end: timing.end,
      },
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
      schedule: buildSchedulePayload(league, league.currentRound, req.user._id, true),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to start event",
    });
  }
});

// @route   POST /api/events/:eventId/advance-round
// @desc    Advance to next round (admin)
// @access  Private (admin)
router.post("/:eventId/advance-round", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const advanced = advanceRoundIfComplete(league);
    if (!advanced && (league.currentRound || 1) < (league.matches || []).reduce(
      (max, match) => Math.max(max, match.eventRound || 1),
      0,
    )) {
      league.currentRound = (league.currentRound || 1) + 1;
    }

    await league.save();

    res.status(200).json({
      success: true,
      message: "Round advanced",
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to advance round",
    });
  }
});

// @route   POST /api/events/:eventId/close-registration
// @desc    Close registration (admin)
// @access  Private (admin)
router.post("/:eventId/close-registration", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const basis = req.body?.groupingBasis === "age" ? "age" : "score";

    // After event start: same path as automatic check-in close (bump + generate)
    if (hasEventStarted(league)) {
      const result = await finalizeCheckInWindow(league, { groupingBasis: basis });
      const fresh = (await League.findById(league._id)) || league;
      return res.status(200).json({
        success: true,
        message: result.message || "Check-in closed and groups generated",
        event: mapLeagueForUser(fresh, req.user._id, { isAdmin: true }),
      });
    }

    league.registrationStatus = "closed";
    league.registrationEndDate = new Date();

    // Scores already in — never wipe a live scored schedule
    if (league.groupsGenerated && hasCompletedScores(league)) {
      await league.save();
      return res.status(200).json({
        success: true,
        message: "Registration closed. Matches already have scores — existing schedule was kept.",
        event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
      });
    }

    // Pre-start admin path (tests / tooling): generate for checked-in main only
    const minPlayers = getMinPlayers(league.type);
    const usesPartners = supportsPartners(league.eventFormat);
    const checkedInPlayers = (league.joinedUsers || []).filter(
      (member) => !member.isWaitlisted && member.checkedIn,
    );

    if (checkedInPlayers.length === 0) {
      league.groupsGenerated = false;
      league.groups = [];
      league.teams = [];
      league.matches = [];
      await league.save();
      return res.status(200).json({
        success: true,
        message: "Registration closed — no one checked in. No matches generated.",
        event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
      });
    }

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

    let message = "Registration closed";
    if (canGenerate) {
      league.groupingBasis = basis;
      await saveLeagueWithStructure(league);
      message = `Registration closed — groups generated for ${checkedInPlayers.length} checked-in player(s) by ${basis}`;
    } else {
      league.groupsGenerated = false;
      league.groups = [];
      league.teams = [];
      league.matches = [];
      await league.save();
      message = usesPartners
        ? `Registration closed — only ${checkedInPlayers.length} checked in; not enough paired players for matches`
        : `Registration closed — only ${checkedInPlayers.length} checked in; not enough players for matches`;
    }

    res.status(200).json({
      success: true,
      message,
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to close registration",
    });
  }
});

// @route   POST /api/events/:eventId/reopen-registration
// @desc    Reopen registration so players can join or waitlist (admin)
// @access  Private (admin)
router.post("/:eventId/reopen-registration", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    league.registrationStatus = "open";
    const eventDate = league.eventDateTime || league.tournamentStartDate || new Date();
    const reopenUntil = new Date(eventDate);
    reopenUntil.setDate(reopenUntil.getDate() - 1);
    if (reopenUntil <= new Date()) {
      reopenUntil.setTime(Date.now() + 24 * 60 * 60 * 1000);
    }
    league.registrationEndDate = reopenUntil;

    await league.save();

    res.status(200).json({
      success: true,
      message: "Registration reopened. New signups go to the waiting list if the event is full.",
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to reopen registration",
    });
  }
});

// @route   POST /api/events/:eventId/generate-groups
// @desc    Generate groups after registration closes (admin)
// @access  Private (admin)
router.post("/:eventId/generate-groups", protect, requireAdmin, async (req, res) => {
  try {
    const { groupingBasis } = req.body;
    const basis = groupingBasis === "age" ? "age" : "score";

    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (league.registrationStatus !== "closed") {
      return res.status(400).json({
        success: false,
        message: "Close registration before generating groups",
      });
    }

    const minPlayers = getMinPlayers(league.type);
    const usesPartners = supportsPartners(league.eventFormat);
    const checkedInPlayers = (league.joinedUsers || []).filter(
      (member) => !member.isWaitlisted && member.checkedIn,
    );

    if (checkedInPlayers.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No one checked in. Check players in before generating groups.",
      });
    }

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
      return res.status(400).json({
        success: false,
        message: usesPartners
          ? `Only ${checkedInPlayers.length} checked in; not enough paired players for matches`
          : `Only ${checkedInPlayers.length} checked in; not enough players for matches`,
      });
    }

    league.groupingBasis = basis;
    await saveLeagueWithStructure(league);

    res.status(200).json({
      success: true,
      message: `Groups generated for ${checkedInPlayers.length} checked-in player(s) by ${basis}`,
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate groups",
    });
  }
});


// @route   POST /api/events/:eventId/generate-brackets
// @desc    Build main + consolation brackets after group stage completes (admin)
// @access  Private (admin)
router.post("/:eventId/generate-brackets", protect, requireAdmin, async (req, res) => {
  try {
    const league = await League.findById(req.params.eventId);
    if (!league) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const { appendEliminationBrackets } = require("../services/leagueScheduler");
    const { buildTeamStandingsByGroup } = require("../utils/matchSchedule");
    const result = appendEliminationBrackets(league, buildTeamStandingsByGroup(league));
    if (!result.applied) {
      return res.status(400).json({
        success: false,
        message:
          result.reason === "group_incomplete"
            ? "Finish all group matches before generating brackets"
            : result.reason === "already_present"
              ? "Elimination brackets already exist"
              : "Not enough teams to build brackets",
        reason: result.reason,
      });
    }

    const { applyScheduledEventEnd } = require("../utils/eventDisplay");
    applyScheduledEventEnd(league);
    await league.save();

    res.status(200).json({
      success: true,
      message: `Added ${result.added} bracket match(es)`,
      event: mapLeagueForUser(league, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate brackets",
    });
  }
});

module.exports = router;
