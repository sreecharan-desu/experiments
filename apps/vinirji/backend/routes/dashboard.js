const express = require("express");
const User = require("../models/User");
const League = require("../models/League");
const { protect } = require("../middleware/auth");
const { mapEventSummary } = require("../utils/leagueMapper");
const { isAdminEmail } = require("../constants/admin");
const { isEventCompleted } = require("../utils/eventDisplay");
const { buildRatingProgress } = require("../utils/ratingProgress");

const router = express.Router();

const getDisplayName = (user) => {
  const fullName = String(user.fullName || "").trim();
  if (fullName) return fullName;
  return [user.firstName, user.middleName, user.lastName].filter(Boolean).join(" ").trim() || "Unknown User";
};

const resolveIsAdmin = (user) => user?.role === "admin" || isAdminEmail(user?.email);

const getUserRank = (users, userId) => {
  const sorted = [...users].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const index = sorted.findIndex((entry) => String(entry._id) === String(userId));
  return index >= 0 ? index + 1 : null;
};

// @route   GET /api/dashboard/summary
// @desc    Dashboard data derived from live records
// @access  Private
router.get("/summary", protect, async (req, res) => {
  try {
    const userId = String(req.user._id);
    const isAdmin = resolveIsAdmin(req.user);

    const users = await User.find({})
      .select("firstName middleName lastName fullName playerId rating")
      .lean();

    const rank = getUserRank(users, userId);

    const leaderboard = [...users]
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 10)
      .map((entry, index) => ({
        rank: index + 1,
        name: getDisplayName(entry),
        playerId: entry.playerId ?? null,
        rating: entry.rating ?? null,
      }));

    const leagues = await League.find({}).sort({ eventDateTime: 1 }).lean();

    const joinedLeagues = leagues.filter((league) => Array.isArray(league.joinedUsers)
      && league.joinedUsers.some((member) => String(member.userId) === userId));

    const joinedEvents = joinedLeagues.map((league) => (
      mapEventSummary(league, req.user._id, { isAdmin })
    ));

    // Use session end (not start-of-day) so finished events leave Upcoming
    const upcomingJoined = joinedEvents.filter((_, index) => (
      !isEventCompleted(joinedLeagues[index])
    ));

    const pastJoined = joinedEvents
      .filter((_, index) => isEventCompleted(joinedLeagues[index]))
      .sort((a, b) => new Date(b.eventDate) - new Date(a.eventDate));

    const recentActivity = pastJoined.slice(0, 5).map((event) => ({
      id: event.id,
      title: event.name,
      subtitle: event.organizerClub || "Host club not available",
      meta: event.displayTitle,
    }));

    const ratingProgress = buildRatingProgress(req.user, leagues);

    res.status(200).json({
      success: true,
      summary: {
        profile: {
          rating: req.user.rating ?? null,
          playerId: req.user.playerId ?? null,
          rank,
        },
        events: {
          upcoming: upcomingJoined,
          past: pastJoined.slice(0, 5),
          totalJoined: joinedEvents.length,
        },
        ladders: {
          upcoming: upcomingJoined,
          past: pastJoined.slice(0, 5),
          totalJoined: joinedEvents.length,
        },
        recentActivity,
        leaderboard,
        ratingProgress,
        matchStats: {
          matchesPlayed: null,
          wins: null,
          losses: null,
          winRate: null,
          pointsScored: null,
          pointsConceded: null,
          matchesRemaining: null,
          momentum: null,
          lastFiveResults: null,
          bestSetMargin: null,
          averageMatchTime: null,
          performanceBreakdown: null,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to load dashboard summary",
    });
  }
});

module.exports = router;
