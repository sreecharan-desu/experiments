const mongoose = require("mongoose");

const memberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    rating: {
      type: Number,
      default: null,
    },
    playerId: {
      type: Number,
      default: null,
    },
    checkedIn: {
      type: Boolean,
      default: false,
    },
    partnerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    partnerRequestUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    partnerNotice: {
      type: String,
      trim: true,
      default: null,
    },
    isWaitlisted: {
      type: Boolean,
      default: false,
    },
    firstName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      trim: true,
      default: "",
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const teamMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    rating: { type: Number, default: 0 },
  },
  { _id: false },
);

const teamSchema = new mongoose.Schema(
  {
    teamKey: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    groupName: { type: String, trim: true, default: null },
    memberUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    members: [teamMemberSchema],
    combinedRating: { type: Number, default: 0 },
  },
  { _id: false },
);

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    ratingRange: {
      min: { type: Number, default: null },
      max: { type: Number, default: null },
    },
    teams: [teamSchema],
  },
  { _id: false },
);

const matchSchema = new mongoose.Schema(
  {
    matchKey: { type: String, required: true, trim: true },
    groupName: { type: String, trim: true },
    stage: {
      type: String,
      enum: ["group", "main", "consolation"],
      default: "group",
    },
    roundNumber: { type: Number, default: 1 },
    slotOrder: { type: Number, default: 0 },
    isRestRound: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "completed", "rest"],
      default: "pending",
    },
    label: { type: String, trim: true, default: "" },
    homeTeamKey: { type: String, trim: true, default: null },
    awayTeamKey: { type: String, trim: true, default: null },
    homeTeamName: { type: String, trim: true, default: null },
    awayTeamName: { type: String, trim: true, default: null },
    homeCombinedRating: { type: Number, default: null },
    awayCombinedRating: { type: Number, default: null },
    eventRound: { type: Number, default: 1 },
    courtNumber: { type: Number, default: null },
    homeSets: { type: [Number], default: [] },
    awaySets: { type: [Number], default: [] },
    homePlayers: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      name: { type: String, trim: true },
      playerId: { type: Number, default: null },
      rating: { type: Number, default: null },
    }],
    awayPlayers: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      name: { type: String, trim: true },
      playerId: { type: Number, default: null },
      rating: { type: Number, default: null },
    }],
    completedAt: { type: Date, default: null },
    unrated: { type: Boolean, default: false },
    scoreProposal: {
      status: {
        type: String,
        enum: ["none", "pending", "rejected", "confirmed"],
        default: "none",
      },
      proposedHomeSets: { type: [Number], default: [] },
      proposedAwaySets: { type: [Number], default: [] },
      proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      proposedAt: { type: Date, default: null },
      homeConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      awayConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      rejectedAt: { type: Date, default: null },
      dismissedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    },
    scoreActivityLog: [{
      type: {
        type: String,
        enum: ["proposed", "revised", "confirmed", "rejected", "dismissed", "finalized"],
        required: true,
      },
      side: {
        type: String,
        enum: ["home", "away", null],
        default: null,
      },
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      homeSets: { type: [Number], default: [] },
      awaySets: { type: [Number], default: [] },
      at: { type: Date, default: Date.now },
    }],
  },
  { _id: false },
);

const leagueSchema = new mongoose.Schema(
  {
    leagueName: {
      type: String,
      required: [true, "Event name is required"],
      trim: true,
    },
    sport: {
      type: String,
      required: [true, "Sport is required"],
      trim: true,
    },
    type: {
      type: String,
      required: [true, "Type is required"],
      enum: ["single", "doubles"],
      lowercase: true,
      trim: true,
    },
    registrationStartDate: {
      type: Date,
      required: [true, "Registration start date is required"],
    },
    registrationEndDate: {
      type: Date,
      required: [true, "Registration end date is required"],
    },
    tournamentStartDate: {
      type: Date,
      required: [true, "Tournament start date is required"],
    },
    tournamentEndDate: {
      type: Date,
      required: [true, "Tournament end date is required"],
    },
    entryFee: {
      type: String,
      required: [true, "Entry fee is required"],
      trim: true,
    },
    maxParticipants: {
      type: Number,
      default: 32,
    },
    groupCount: {
      type: Number,
      default: 4,
    },
    teamsPerGroup: {
      type: Number,
      default: 4,
    },
    playersPerTeam: {
      type: Number,
      default: 2,
    },
    minMatchesBetween: {
      type: Number,
      default: 2,
      min: 1,
      max: 4,
    },
    restRoundsBetween: {
      type: Number,
      default: 1,
      min: 0,
    },
    status: {
      type: String,
      enum: ["open", "forming", "ready", "in_progress", "completed"],
      default: "open",
    },
    organizerClub: {
      type: String,
      trim: true,
      default: "",
    },
    region: {
      type: String,
      enum: ["seattle", "boston", "other"],
      default: "other",
      lowercase: true,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    courts: {
      type: Number,
      default: 4,
      min: 1,
    },
    durationMinutes: {
      type: Number,
      default: 60,
      min: 15,
    },
    options: {
      publicSignup: { type: Boolean, default: true },
      organizerDirect: { type: Boolean, default: false },
      autoOpenCheckIn: { type: Boolean, default: true },
      waitingListAtCapacity: { type: Boolean, default: true },
      unrated: { type: Boolean, default: false },
      fullyMixedMixer: { type: Boolean, default: false },
    },
    tournamentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tournament",
      default: null,
    },
    tournamentName: {
      type: String,
      trim: true,
      default: null,
    },
    ladderDateTime: {
      type: Date,
      default: null,
    },
    ladderFormat: {
      type: String,
      default: null,
    },
    eventDateTime: {
      type: Date,
      default: null,
    },
    eventFormat: {
      type: String,
      enum: [
        "standard_doubles_mixer",
        "standard_singles_mixer",
        "rotary_doubles_mixer",
        "fixed_partner_doubles",
        "beginner_doubles_mixer",
        "social_doubles_mixer",
      ],
      default: "standard_doubles_mixer",
    },
    registrationStatus: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
    },
    groupingBasis: {
      type: String,
      enum: ["score", "age"],
    },
    groupsGenerated: {
      type: Boolean,
      default: false,
    },
    currentRound: {
      type: Number,
      default: 1,
      min: 1,
    },
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByUsername: {
      type: String,
      required: true,
      trim: true,
    },
    createdByEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    joinedUsers: [memberSchema],
    groups: {
      type: [groupSchema],
      default: [],
    },
    teams: {
      type: [teamSchema],
      default: [],
    },
    matches: {
      type: [matchSchema],
      default: [],
    },
    waitlistedPlayers: {
      type: [memberSchema],
      default: [],
    },
    structureMeta: {
      participantCount: { type: Number, default: 0 },
      teamCount: { type: Number, default: 0 },
      matchCount: { type: Number, default: 0 },
      restRoundCount: { type: Number, default: 0 },
      lastSyncedAt: { type: Date, default: null },
    },
  },
  {
    collection: "league",
    timestamps: true,
  },
);

module.exports = mongoose.model("League", leagueSchema);
