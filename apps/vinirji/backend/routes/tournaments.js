const express = require("express");
const Tournament = require("../models/Tournament");
const League = require("../models/League");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/requireAdmin");
const { isAdminEmail } = require("../constants/admin");
const { mapTournamentSummary, mapTournamentDetail } = require("../utils/tournamentMapper");
const { getLeagueCapacity } = require("../services/leagueScheduler");
const { normalizeLadderOptions } = require("../utils/ladderOptions");

const router = express.Router();

const resolveIsAdmin = (user) => user?.role === "admin" || isAdminEmail(user?.email);

// @route   GET /api/tournaments
// @desc    List tournaments (upcoming/past with filters)
// @access  Private
router.get("/", protect, async (req, res) => {
  try {
    const period = String(req.query.period || "upcoming").toLowerCase();
    const region = String(req.query.region || "all").toLowerCase();
    const isAdmin = resolveIsAdmin(req.user);

    const query = {};
    if (region && region !== "all") {
      query.region = region;
    }

    const now = new Date();
    if (period === "past") {
      query.endDate = { $lt: now };
    } else {
      query.endDate = { $gte: now };
    }

    const sortOrder = period === "past" ? { startDate: -1 } : { startDate: 1 };
    const tournaments = await Tournament.find(query)
      .populate("eventIds")
      .sort(sortOrder);

    const formatted = tournaments.map((t) => (
      mapTournamentSummary(t, req.user._id, { isAdmin })
    ));

    res.status(200).json({
      success: true,
      tournaments: formatted,
    });
  } catch (error) {
    console.error("Error fetching tournaments:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch tournaments",
    });
  }
});

// @route   GET /api/tournaments/:tournamentId
// @desc    Get detailed tournament with tabs data (overview, events, players, matches, draws)
// @access  Private
router.get("/:tournamentId", protect, async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.tournamentId)
      .populate("eventIds");

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: "Tournament not found",
      });
    }

    const isAdmin = resolveIsAdmin(req.user);
    const detail = mapTournamentDetail(tournament, req.user._id, { isAdmin });

    res.status(200).json({
      success: true,
      tournament: detail,
    });
  } catch (error) {
    console.error("Error fetching tournament detail:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch tournament details",
    });
  }
});

// @route   POST /api/tournaments
// @desc    Create a new tournament with multiple events
// @access  Private (Admin only)
router.post("/", protect, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      sport = "badminton",
      organizerClub,
      location,
      country = "",
      region = "other",
      startDate,
      endDate,
      registrationStartDate,
      registrationEndDate,
      entryFee = "",
      description = "",
      venueDetails = "",
      rules = "",
      badgeText = "",
      timeline = {},
      organization = {},
      venue = {},
      contact = {},
      pricing = {},
      participationLimit = {},
      regulations = {},
      events = [],
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: "Tournament name is required",
      });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Tournament start date and end date are required",
      });
    }

    const parsedStart = new Date(startDate);
    const parsedEnd = new Date(endDate);
    if (parsedStart > parsedEnd) {
      return res.status(400).json({
        success: false,
        message: "Start date must be before or equal to end date",
      });
    }

    const clubName = String(organizerClub || organization?.name || req.user.fullName || "").trim();
    const derivedBadge = String(badgeText || "").trim() || name.trim().slice(0, 4).toUpperCase();
    const toDate = (value) => (value ? new Date(value) : null);

    // 1. Create Tournament document — only persist provided fields (no filler defaults)
    const tournament = await Tournament.create({
      name: String(name).trim(),
      sport: String(sport || "badminton").trim().toLowerCase(),
      organizerClub: clubName,
      location: String(location || "").trim(),
      country: String(country || venue?.country || "").trim(),
      region: String(region || "other").trim().toLowerCase(),
      startDate: parsedStart,
      endDate: parsedEnd,
      registrationStartDate: registrationStartDate ? new Date(registrationStartDate) : null,
      registrationEndDate: registrationEndDate ? new Date(registrationEndDate) : null,
      entryFee: String(entryFee || "").trim(),
      description: String(description || "").trim(),
      venueDetails: String(venueDetails || "").trim(),
      rules: String(rules || "").trim(),
      badgeText: derivedBadge,
      status: parsedEnd < new Date() ? "completed" : "upcoming",
      timeline: {
        entryOpens: toDate(timeline.entryOpens || registrationStartDate),
        closingDeadline: toDate(timeline.closingDeadline || registrationEndDate),
        withdrawalDeadline: toDate(timeline.withdrawalDeadline),
        startTournament: toDate(timeline.startTournament || startDate),
        endTournament: toDate(timeline.endTournament || endDate),
        drawPostingDate: toDate(timeline.drawPostingDate),
        schedulePostingDate: toDate(timeline.schedulePostingDate),
      },
      organization: {
        name: String(organization.name || clubName || "").trim(),
        website: String(organization.website || "").trim(),
      },
      venue: {
        name: String(venue.name || "").trim(),
        address: String(venue.address || "").trim(),
        city: String(venue.city || "").trim(),
        state: String(venue.state || "").trim(),
        zipCode: String(venue.zipCode || "").trim(),
        country: String(venue.country || country || "").trim(),
        phone: String(venue.phone || "").trim(),
        email: String(venue.email || "").trim(),
        website: String(venue.website || "").trim(),
      },
      contact: {
        name: String(contact.name || "").trim(),
        phone: String(contact.phone || "").trim(),
        email: String(contact.email || "").trim(),
      },
      pricing: {
        firstEventFee: pricing.firstEventFee === null || pricing.firstEventFee === undefined || pricing.firstEventFee === ""
          ? null
          : Number(pricing.firstEventFee),
        additionalEventFee: pricing.additionalEventFee === null || pricing.additionalEventFee === undefined || pricing.additionalEventFee === ""
          ? null
          : Number(pricing.additionalEventFee),
        currency: String(pricing.currency || "USD").trim(),
      },
      participationLimit: {
        maxTotal: participationLimit.maxTotal == null || participationLimit.maxTotal === "" ? null : Number(participationLimit.maxTotal),
        maxSingles: participationLimit.maxSingles == null || participationLimit.maxSingles === "" ? null : Number(participationLimit.maxSingles),
        maxDoubles: participationLimit.maxDoubles == null || participationLimit.maxDoubles === "" ? null : Number(participationLimit.maxDoubles),
        maxMixed: participationLimit.maxMixed == null || participationLimit.maxMixed === "" ? null : Number(participationLimit.maxMixed),
      },
      regulations: {
        datesText: String(regulations.datesText || "").trim(),
        locationText: String(regulations.locationText || "").trim(),
        prizeText: String(regulations.prizeText || "").trim(),
        scheduleText: String(regulations.scheduleText || "").trim(),
        entryDeadlineText: String(regulations.entryDeadlineText || "").trim(),
        withdrawalDeadlineText: String(regulations.withdrawalDeadlineText || "").trim(),
        drawPostingText: String(regulations.drawPostingText || "").trim(),
        schedulePostingText: String(regulations.schedulePostingText || "").trim(),
        participationLimitText: String(regulations.participationLimitText || "").trim(),
        formatText: String(regulations.formatText || "").trim(),
        rulesText: String(regulations.rulesText || rules || "").trim(),
        entryFeesText: String(regulations.entryFeesText || entryFee || "").trim(),
        ageEligibilityText: String(regulations.ageEligibilityText || "").trim(),
        entryFeesCoverText: String(regulations.entryFeesCoverText || "").trim(),
        sponsorsText: String(regulations.sponsorsText || "").trim(),
        parkingText: String(regulations.parkingText || "").trim(),
        waiverText: String(regulations.waiverText || "").trim(),
      },
      eventIds: [],
      createdByUserId: req.user._id,
      createdByUsername: clubName || String(req.user.fullName || "admin"),
      createdByEmail: String(req.user.email || "").toLowerCase(),
    });

    // 2. Create child events if provided
    const createdEventIds = [];
    if (Array.isArray(events) && events.length > 0) {
      for (const ev of events) {
        const evName = String(ev.name || `${tournament.name} - ${ev.eventFormat || "Event"}`).trim();
        const evType = ev.type === "single" ? "single" : "doubles";
        const capacity = getLeagueCapacity(evType, Number(ev.maxParticipants) || (evType === "doubles" ? 24 : 16));
        const evStart = ev.eventDateTime ? new Date(ev.eventDateTime) : parsedStart;
        const evDuration = Number(ev.durationMinutes) >= 15 ? Number(ev.durationMinutes) : 60;
        const evEnd = new Date(evStart.getTime() + evDuration * 60 * 1000);

        const childLeague = await League.create({
          leagueName: evName,
          sport: tournament.sport,
          type: evType,
          eventFormat: ev.eventFormat || (evType === "single" ? "standard_singles_mixer" : "fixed_partner_doubles"),
          ladderFormat: ev.eventFormat || (evType === "single" ? "standard_singles_mixer" : "fixed_partner_doubles"),
          tournamentId: tournament._id,
          tournamentName: tournament.name,
          registrationStartDate: tournament.registrationStartDate,
          registrationEndDate: tournament.registrationEndDate,
          tournamentStartDate: evStart,
          tournamentEndDate: evEnd,
          eventDateTime: evStart,
          ladderDateTime: evStart,
          entryFee: String(ev.entryFee || tournament.entryFee || "Free").trim(),
          organizerClub: tournament.organizerClub,
          region: tournament.region,
          location: tournament.location,
          courts: Number(ev.courts) > 0 ? Number(ev.courts) : 4,
          durationMinutes: evDuration,
          options: normalizeLadderOptions(ev.options),
          registrationStatus: "open",
          groupsGenerated: false,
          playersPerTeam: capacity.playersPerTeam,
          maxParticipants: capacity.maxParticipants,
          groupCount: 0,
          teamsPerGroup: 0,
          createdByUserId: req.user._id,
          createdByUsername: tournament.organizerClub || String(req.user.fullName || "admin"),
          createdByEmail: String(req.user.email || "").toLowerCase(),
          joinedUsers: [],
        });

        createdEventIds.push(childLeague._id);
      }

      tournament.eventIds = createdEventIds;
      await tournament.save();
    }

    const populated = await Tournament.findById(tournament._id).populate("eventIds");
    const detail = mapTournamentDetail(populated, req.user._id, { isAdmin: true });

    res.status(201).json({
      success: true,
      message: `Tournament created successfully with ${createdEventIds.length} event(s)`,
      tournament: detail,
    });
  } catch (error) {
    console.error("Error creating tournament:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create tournament",
    });
  }
});

// @route   POST /api/tournaments/:tournamentId/events
// @desc    Add an event to an existing tournament
// @access  Private (Admin only)
router.post("/:tournamentId/events", protect, requireAdmin, async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.tournamentId);
    if (!tournament) {
      return res.status(404).json({ success: false, message: "Tournament not found" });
    }

    const ev = req.body;
    const evName = String(ev.name || `${tournament.name} - Event`).trim();
    const evType = ev.type === "single" ? "single" : "doubles";
    const capacity = getLeagueCapacity(evType, Number(ev.maxParticipants) || (evType === "doubles" ? 24 : 16));
    const evStart = ev.eventDateTime ? new Date(ev.eventDateTime) : tournament.startDate;
    const evDuration = Number(ev.durationMinutes) >= 15 ? Number(ev.durationMinutes) : 60;
    const evEnd = new Date(evStart.getTime() + evDuration * 60 * 1000);

    const childLeague = await League.create({
      leagueName: evName,
      sport: tournament.sport,
      type: evType,
      eventFormat: ev.eventFormat || (evType === "single" ? "standard_singles_mixer" : "fixed_partner_doubles"),
      ladderFormat: ev.eventFormat || (evType === "single" ? "standard_singles_mixer" : "fixed_partner_doubles"),
      tournamentId: tournament._id,
      tournamentName: tournament.name,
      registrationStartDate: tournament.registrationStartDate,
      registrationEndDate: tournament.registrationEndDate,
      tournamentStartDate: evStart,
      tournamentEndDate: evEnd,
      eventDateTime: evStart,
      ladderDateTime: evStart,
      entryFee: String(ev.entryFee || tournament.entryFee || "Free").trim(),
      organizerClub: tournament.organizerClub,
      region: tournament.region,
      location: tournament.location,
      courts: Number(ev.courts) > 0 ? Number(ev.courts) : 4,
      durationMinutes: evDuration,
      options: normalizeLadderOptions(ev.options),
      registrationStatus: "open",
      groupsGenerated: false,
      playersPerTeam: capacity.playersPerTeam,
      maxParticipants: capacity.maxParticipants,
      groupCount: 0,
      teamsPerGroup: 0,
      createdByUserId: req.user._id,
      createdByUsername: tournament.organizerClub || String(req.user.fullName || "admin"),
      createdByEmail: String(req.user.email || "").toLowerCase(),
      joinedUsers: [],
    });

    tournament.eventIds.push(childLeague._id);
    await tournament.save();

    const populated = await Tournament.findById(tournament._id).populate("eventIds");
    const detail = mapTournamentDetail(populated, req.user._id, { isAdmin: true });

    res.status(201).json({
      success: true,
      message: "Event added to tournament successfully",
      tournament: detail,
    });
  } catch (error) {
    console.error("Error adding event to tournament:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to add event to tournament",
    });
  }
});

// @route   POST /api/tournaments/:tournamentId/favorite
// @desc    Toggle favorite on a tournament
// @access  Private
router.post("/:tournamentId/favorite", protect, async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.tournamentId);
    if (!tournament) {
      return res.status(404).json({ success: false, message: "Tournament not found" });
    }

    const userIdStr = String(req.user._id);
    const existingIndex = (tournament.favoritedByUserIds || []).findIndex(
      (id) => String(id) === userIdStr,
    );

    let isFavorited = false;
    if (existingIndex >= 0) {
      tournament.favoritedByUserIds.splice(existingIndex, 1);
      isFavorited = false;
    } else {
      tournament.favoritedByUserIds.push(req.user._id);
      isFavorited = true;
    }

    await tournament.save();

    res.status(200).json({
      success: true,
      isFavorited,
      favoriteCount: tournament.favoritedByUserIds.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to toggle favorite",
    });
  }
});

// @route   POST /api/tournaments/:tournamentId/enter
// @desc    Register a player for tournament events with partner info, t-shirt size, and fee calculation
// @access  Private
router.post("/:tournamentId/enter", protect, async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.tournamentId).populate("eventIds");
    if (!tournament) {
      return res.status(404).json({ success: false, message: "Tournament not found" });
    }

    const {
      name,
      email,
      phone = "",
      address = "",
      zipCode = "",
      city = "",
      state = "",
      country = "USA",
      memberId = null,
      club = "",
      tShirtSize = "Adult-M",
      remarks = "",
      agreedToRegulations = true,
      selectedEvents = [],
    } = req.body;

    if (!Array.isArray(selectedEvents) || selectedEvents.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one event to register",
      });
    }

    const maxAllowed = tournament.participationLimit?.maxTotal || 3;
    if (selectedEvents.length > maxAllowed) {
      return res.status(400).json({
        success: false,
        message: `You can select a maximum of ${maxAllowed} events for this tournament`,
      });
    }

    const firstFee = tournament.pricing?.firstEventFee ?? 70;
    const addFee = tournament.pricing?.additionalEventFee ?? 15;
    const totalFee = firstFee + (selectedEvents.length - 1) * addFee;

    const eventRegistrations = [];
    const eventIdsEntered = [];

    for (let i = 0; i < selectedEvents.length; i += 1) {
      const item = selectedEvents[i];
      const evDoc = tournament.eventIds.find((e) => String(e._id) === String(item.eventId));
      const evName = evDoc?.leagueName || evDoc?.name || item.eventName || `Event #${i + 1}`;
      const evFee = i === 0 ? firstFee : addFee;

      eventRegistrations.push({
        eventId: item.eventId,
        eventName: evName,
        partnerName: item.partnerName ? String(item.partnerName).trim() : null,
        partnerMemberId: item.partnerMemberId ? String(item.partnerMemberId).trim() : null,
        fee: evFee,
      });

      eventIdsEntered.push(String(item.eventId));
    }

    const userIdStr = String(req.user._id);
    const existingIndex = (tournament.playerRegistrations || []).findIndex(
      (r) => String(r.userId) === userIdStr,
    );

    const playerName = name || req.user.fullName || `${req.user.firstName} ${req.user.lastName}`.trim();
    const playerEmail = email || req.user.email;
    const playerMemberId = memberId ? Number(memberId) : (req.user.playerId || null);

    const registrationData = {
      userId: req.user._id,
      name: playerName,
      email: playerEmail,
      phone: phone || req.user.mobileNumber || "",
      address: address || "",
      zipCode: zipCode || "",
      city: city || req.user.city || "",
      state: state || req.user.state || "",
      country: country || req.user.country || "USA",
      memberId: playerMemberId,
      club: club || "Northwest Badminton Club",
      events: eventRegistrations,
      totalFee,
      tShirtSize: tShirtSize || "Adult-M",
      remarks: remarks || "",
      agreedToRegulations: Boolean(agreedToRegulations),
      registeredAt: new Date(),
    };

    if (existingIndex >= 0) {
      tournament.playerRegistrations[existingIndex] = registrationData;
    } else {
      tournament.playerRegistrations.push(registrationData);
    }

    await tournament.save();

    // Now update individual League (sub-event) documents
    for (const evDoc of tournament.eventIds) {
      const isSelected = eventIdsEntered.includes(String(evDoc._id));
      const league = await League.findById(evDoc._id);
      if (!league) continue;

      const userJoinedIdx = (league.joinedUsers || []).findIndex(
        (u) => String(u.userId) === userIdStr,
      );

      if (isSelected) {
        const matchingEv = eventRegistrations.find((e) => String(e.eventId) === String(evDoc._id));
        const memberEntry = {
          userId: req.user._id,
          username: playerName,
          email: playerEmail,
          playerId: playerMemberId,
          rating: req.user.rating ?? null,
          checkedIn: false,
          isWaitlisted: false,
          firstName: req.user.firstName || playerName.split(" ")[0] || "Player",
          lastName: req.user.lastName || playerName.split(" ").slice(1).join(" ") || "",
          partnerUserId: null,
          joinedAt: new Date(),
        };

        if (userJoinedIdx >= 0) {
          league.joinedUsers[userJoinedIdx] = {
            ...league.joinedUsers[userJoinedIdx].toObject(),
            ...memberEntry,
          };
        } else {
          league.joinedUsers.push(memberEntry);
        }
        await league.save();
      } else if (userJoinedIdx >= 0) {
        // If previously joined this event but now unselected, remove from this event
        league.joinedUsers.splice(userJoinedIdx, 1);
        await league.save();
      }
    }

    // Optionally update user contact info if provided
    if (phone || city || state) {
      const userUpdate = {};
      if (phone && !req.user.mobileNumber) userUpdate.mobileNumber = phone;
      if (city && !req.user.city) userUpdate.city = city;
      if (state && !req.user.state) userUpdate.state = state;
      if (Object.keys(userUpdate).length > 0) {
        await User.findByIdAndUpdate(req.user._id, { $set: userUpdate });
      }
    }

    const reloaded = await Tournament.findById(tournament._id).populate("eventIds");
    const isAdmin = resolveIsAdmin(req.user);
    const detail = mapTournamentDetail(reloaded, req.user._id, { isAdmin });

    res.status(200).json({
      success: true,
      message: `Successfully entered ${tournament.name}!`,
      tournament: detail,
      registration: registrationData,
    });
  } catch (error) {
    console.error("Error entering tournament:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit tournament entry",
    });
  }
});

// @route   DELETE /api/tournaments/:tournamentId
// @desc    Delete tournament and its events
// @access  Private (Admin only)
router.delete("/:tournamentId", protect, requireAdmin, async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.tournamentId);
    if (!tournament) {
      return res.status(404).json({ success: false, message: "Tournament not found" });
    }

    if (Array.isArray(tournament.eventIds) && tournament.eventIds.length > 0) {
      await League.deleteMany({ _id: { $in: tournament.eventIds } });
    }

    await Tournament.findByIdAndDelete(req.params.tournamentId);

    res.status(200).json({
      success: true,
      message: "Tournament and associated events deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete tournament",
    });
  }
});

module.exports = router;
