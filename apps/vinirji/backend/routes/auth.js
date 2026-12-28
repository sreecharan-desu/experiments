const express = require("express");
const jwt = require("jsonwebtoken");
const passport = require("passport");
const User = require("../models/User");
const League = require("../models/League");
const { protect } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/requireAdmin");
const { getLeagueCapacity } = require("../services/leagueScheduler");
const { isAdminEmail } = require("../constants/admin");
const { EVENT_FORMATS, formatToType } = require("../constants/eventFormats");
const { REGION_VALUES } = require("../constants/regions");
const { getNextPlayerId } = require("../utils/playerId");
const { mapUserForClient } = require("../utils/userMapper");
const { mapLeagueForUser } = require("../utils/leagueMapper");
const { normalizeEventOptions } = require("../utils/eventOptions");

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const router = express.Router();

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const getDisplayUsername = (user) => {
  if (!user) return "Unknown User";

  const fullName = String(user.fullName || "").trim();
  if (fullName) return fullName;

  const composedName = [user.firstName, user.middleName, user.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return composedName || "Unknown User";
};

const resolveIsAdmin = (user) => user?.role === "admin" || isAdminEmail(user?.email);

const saveLeagueWithStructure = async (league) => {
  await syncLeagueStructure(league, User);
  await league.save();
  return league;
};

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post("/signup", async (req, res) => {
  try {
    const { firstName, middleName, lastName, email, password, confirm } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "First name, last name, email, and password are required",
      });
    }

    if (password !== confirm) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already in use",
      });
    }

    // Create new user
    const playerId = await getNextPlayerId();
    const user = await User.create({
      firstName,
      middleName: middleName || "",
      lastName,
      email: email.toLowerCase(),
      password,
      playerId,
      role: isAdminEmail(email) ? "admin" : "player",
    });

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: mapUserForClient(user),
    });
  } catch (error) {
    console.error("Signup error:", error);

    if (error?.code === 11000 && error?.keyPattern?.email) {
      return res.status(400).json({
        success: false,
        message: "Email already in use",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "An error occurred during signup",
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Find user and include password
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Email is not registered",
      });
    }

    // Check password
    const isPasswordMatch = await user.matchPassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password",
      });
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: mapUserForClient(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "An error occurred during login",
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Send password reset email
// @access  Public
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    // Validation
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    // Check if user exists
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.status(200).json({
        success: true,
        message: "If an account with that email exists, a password reset link has been sent.",
      });
    }

    // In a real application, you would:
    // 1. Generate a reset token
    // 2. Save it to the user model with expiration
    // 3. Send an email with the reset link
    // For now, we'll just return success

    res.status(200).json({
      success: true,
      message: "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred. Please try again.",
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current logged in user
// @access  Private
router.get("/me", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    user: mapUserForClient(req.user),
  });
});

// @route   GET /api/auth/users
// @desc    Get all registered users with leaderboard ranks
// @access  Private
router.get("/users", protect, async (req, res) => {
  try {
    const users = await User.find({})
      .select("firstName middleName lastName fullName createdAt playerId rating")
      .sort({ createdAt: -1 });

    const rankedUsers = users
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .map((user, index) => ({
      id: user._id,
      name: user.fullName || [user.firstName, user.middleName, user.lastName].filter(Boolean).join(" "),
      playerId: user.playerId ?? null,
      rating: user.rating ?? null,
      rank: index + 1,
    }));

    res.status(200).json({
      success: true,
      users: rankedUsers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch registered users",
    });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update current logged in user profile
// @access  Private
router.put("/profile", protect, async (req, res) => {
  try {
    const {
      email,
      fullName,
      gender,
      dob,
      age,
      mobileNumber,
      city,
      state,
      country,
      countryCode,
      interestedSport,
      experience,
      socialMediaLinks,
      profilePhoto,
    } = req.body;

    const loggedInEmail = (req.user.email || "").toLowerCase();
    const providedEmail = (email || "").toLowerCase();

    if (!providedEmail || providedEmail !== loggedInEmail) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized profile update attempt",
      });
    }

    const requiredFields = [fullName, gender, dob, age, city, state, country, interestedSport, experience];
    if (requiredFields.some((value) => !String(value ?? "").trim())) {
      return res.status(400).json({
        success: false,
        message: "Please fill all mandatory fields.",
      });
    }

    const updateData = {
      fullName: String(fullName || "").trim(),
      gender: String(gender || "").trim(),
      dob: new Date(dob),
      age: Number(age),
      mobileNumber: String(mobileNumber || "").trim(),
      city: String(city || "").trim(),
      state: String(state || "").trim(),
      country: String(country || "").trim(),
      countryCode: String(countryCode || "").trim(),
      interestedSport: String(interestedSport || "").trim(),
      experience: String(experience || "").trim(),
      socialMediaLinks: String(socialMediaLinks || "").trim(),
      ...(String(profilePhoto || "").trim() ? { profilePhoto: String(profilePhoto).trim() } : {}),
    };

    const updatedUser = await User.findOneAndUpdate(
      { email: loggedInEmail },
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: mapUserForClient(updatedUser),
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "An error occurred while updating profile",
    });
  }
});

// @route   POST /api/auth/leagues
// @desc    Create a league for the current user
// @access  Private
router.post("/leagues", protect, requireAdmin, async (req, res) => {
  try {
    const {
      leagueName,
      sport,
      type,
      registrationStartDate,
      registrationEndDate,
      tournamentStartDate,
      tournamentEndDate,
      entryFee,
      organizerClub,
      region,
      location,
      courts,
      durationMinutes,
      options,
      eventDateTime,
      eventFormat,
      maxParticipants,
    } = req.body;

    const trimmedLeagueName = String(leagueName || "").trim();
    // Default sport like tournament create — ladder UIs historically omitted it.
    const normalizedSport = String(sport || "badminton").trim().toLowerCase() || "badminton";
    const normalizedFormat = String(eventFormat || "standard_doubles_mixer").trim();
    const normalizedType = EVENT_FORMATS.includes(normalizedFormat)
      ? formatToType(normalizedFormat)
      : String(type || "").trim().toLowerCase();
    const clubName = String(organizerClub || "").trim();
    const capacity = getLeagueCapacity(
      normalizedType,
      Number(maxParticipants) > 0 ? Number(maxParticipants) : null,
    );

    if (!clubName) {
      return res.status(400).json({
        success: false,
        message: "Host club is required",
      });
    }

    const missing = [];
    if (!trimmedLeagueName) missing.push("event name");
    if (!normalizedSport) missing.push("sport");
    if (!normalizedType) missing.push("type");
    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: `${missing.join(", ").replace(/^./, (c) => c.toUpperCase())} ${missing.length === 1 ? "is" : "are"} required`,
      });
    }

    if (!["single", "doubles"].includes(normalizedType)) {
      return res.status(400).json({
        success: false,
        message: "Type must be either single or doubles",
      });
    }

    if (!registrationStartDate || !registrationEndDate || !tournamentStartDate || !tournamentEndDate || !entryFee) {
      return res.status(400).json({
        success: false,
        message: "All date fields and entry fee are required",
      });
    }

    const regStartDate = new Date(registrationStartDate);
    const regEndDate = new Date(registrationEndDate);
    let tourStartDate = new Date(tournamentStartDate);
    let tourEndDate = new Date(tournamentEndDate);
    const eventDate = eventDateTime ? new Date(eventDateTime) : tourStartDate;

    // Schedule Event UI is single-session: keep tournament window aligned to event start
    if (eventDateTime && !Number.isNaN(eventDate.getTime())) {
      tourStartDate = eventDate;
      tourEndDate = eventDate;
    }

    if (Number.isNaN(regStartDate.getTime()) || Number.isNaN(regEndDate.getTime()) || Number.isNaN(tourStartDate.getTime()) || Number.isNaN(tourEndDate.getTime()) || Number.isNaN(eventDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "One or more date/time values are invalid",
      });
    }

    if (regStartDate >= regEndDate) {
      return res.status(400).json({
        success: false,
        message: "Registration open must be before registration close",
      });
    }

    if (regEndDate > eventDate) {
      return res.status(400).json({
        success: false,
        message: "Registration must close on or before the event start",
      });
    }

    // Single-session events may use the same start/end timestamp
    if (tourStartDate > tourEndDate) {
      return res.status(400).json({
        success: false,
        message: "Tournament start date must be on or before end date",
      });
    }

    const createdLeague = await League.create({
      leagueName: trimmedLeagueName,
      sport: normalizedSport,
      type: normalizedType,
      registrationStartDate: regStartDate,
      registrationEndDate: regEndDate,
      tournamentStartDate: tourStartDate,
      tournamentEndDate: tourEndDate,
      eventDateTime: eventDate,
      eventFormat: EVENT_FORMATS.includes(normalizedFormat)
        ? normalizedFormat
        : "standard_doubles_mixer",
      entryFee: String(entryFee || "").trim(),
      organizerClub: clubName,
      region: REGION_VALUES.includes(String(region || "").toLowerCase())
        ? String(region).toLowerCase()
        : "other",
      location: String(location || "").trim(),
      courts: Number(courts) > 0 ? Number(courts) : 4,
      durationMinutes: Number(durationMinutes) >= 15 ? Number(durationMinutes) : 60,
      options: normalizeEventOptions(options),
      registrationStatus: "open",
      groupsGenerated: false,
      playersPerTeam: capacity.playersPerTeam,
      maxParticipants: capacity.maxParticipants,
      groupCount: 0,
      teamsPerGroup: 0,
      createdByUserId: req.user._id,
      createdByUsername: clubName,
      createdByEmail: String(req.user.email || "").toLowerCase(),
      joinedUsers: [],
    });

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      league: mapLeagueForUser(createdLeague, req.user._id, { isAdmin: true }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create event",
    });
  }
});

// @route   GET /api/auth/leagues
// @desc    Get all leagues
// @access  Private
router.get("/leagues", protect, async (req, res) => {
  try {
    const leagues = await League.find({})
      .sort({ createdAt: -1 });

    const formattedLeagues = leagues.map((league) =>
      mapLeagueForUser(league, req.user._id, { isAdmin: resolveIsAdmin(req.user) }),
    );

    res.status(200).json({
      success: true,
      leagues: formattedLeagues,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch events",
    });
  }
});

// @route   POST /api/auth/leagues/:leagueId/join
// @desc    Join a league
// @access  Private
router.post("/leagues/:leagueId/join", protect, async (req, res) => {
  try {
    const { leagueId } = req.params;
    const league = await League.findById(leagueId);

    if (!league) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const isCreator = String(league.createdByUserId) === String(req.user._id);
    const alreadyJoined = Array.isArray(league.joinedUsers)
      && league.joinedUsers.some((member) => String(member.userId) === String(req.user._id));

    if (alreadyJoined) {
      return res.status(200).json({
        success: true,
        message: "Already joined this event",
        league: mapLeagueForUser(league, req.user._id, { isAdmin: resolveIsAdmin(req.user) }),
      });
    }

    if (league.registrationStatus === "closed") {
      return res.status(400).json({
        success: false,
        message: "Registration is closed for this event",
      });
    }

    const { assertPublicSelfSignupAllowed, assertWaitlistAllowed, getEventOptions } = require("../utils/eventOptions");
    const signupGate = assertPublicSelfSignupAllowed(league);
    if (!signupGate.ok) {
      return res.status(signupGate.status).json({
        success: false,
        message: signupGate.message,
      });
    }

    const capacity = league.maxParticipants ?? getLeagueCapacity(league.type).maxParticipants;
    const mainCount = (league.joinedUsers || []).filter((m) => !m.isWaitlisted).length;
    const atCapacity = mainCount >= capacity;
    const waitlistGate = assertWaitlistAllowed(league, atCapacity);
    if (!waitlistGate.ok) {
      return res.status(waitlistGate.status).json({
        success: false,
        message: waitlistGate.message,
      });
    }

    league.joinedUsers.push({
      userId: req.user._id,
      username: getDisplayUsername(req.user),
      email: String(req.user.email || "").toLowerCase(),
      playerId: req.user.playerId ?? null,
      rating: req.user.rating ?? null,
      checkedIn: false,
      isWaitlisted: atCapacity && getEventOptions(league).waitingListAtCapacity,
      joinedAt: new Date(),
    });

    await league.save();

    res.status(200).json({
      success: true,
      message: atCapacity ? "Joined waitlist successfully" : "Joined event successfully",
      league: mapLeagueForUser(league, req.user._id, { isAdmin: resolveIsAdmin(req.user) }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to join event",
    });
  }
});

// @route   GET /api/auth/leagues/:leagueId
// @desc    Get one league with groups and schedule
// @access  Private
router.get("/leagues/:leagueId", protect, async (req, res) => {
  try {
    const league = await League.findById(req.params.leagueId);

    if (!league) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.status(200).json({
      success: true,
      league: mapLeagueForUser(league, req.user._id, { isAdmin: resolveIsAdmin(req.user) }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch event",
    });
  }
});

// @route   GET /api/auth/google
// @desc    Authenticate with Google
// @access  Public
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// @route   GET /api/auth/google/callback
// @desc    Google auth callback
// @access  Public
router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: `${FRONTEND_URL}/signup` }),
  async (req, res) => {
    try {
      // Generate JWT token
      const token = generateToken(req.user._id);

      // Redirect to frontend with token
      res.redirect(`${FRONTEND_URL}/dashboard?token=${token}`);
    } catch (error) {
      console.error('Google auth callback error:', error);
      res.redirect(`${FRONTEND_URL}/signup?error=auth_failed`);
    }
  }
);

module.exports = router;
