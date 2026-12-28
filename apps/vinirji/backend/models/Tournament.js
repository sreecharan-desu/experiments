const mongoose = require("mongoose");

const playerEventRegistrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "League",
      required: true,
    },
    eventName: { type: String, trim: true },
    partnerName: { type: String, trim: true, default: null },
    partnerMemberId: { type: String, trim: true, default: null },
    partnerUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    fee: { type: Number, default: 0 },
  },
  { _id: false },
);

const playerRegistrationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    zipCode: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "USA" },
    memberId: { type: Number, default: null },
    club: { type: String, trim: true, default: "" },
    events: [playerEventRegistrationSchema],
    totalFee: { type: Number, default: 0 },
    tShirtSize: { type: String, trim: true, default: "Adult-M" },
    remarks: { type: String, trim: true, default: "" },
    agreedToRegulations: { type: Boolean, default: true },
    registeredAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const tournamentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tournament name is required"],
      trim: true,
    },
    sport: {
      type: String,
      required: [true, "Sport is required"],
      default: "badminton",
      trim: true,
    },
    organizerClub: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    country: {
      type: String,
      trim: true,
      default: "USA",
    },
    region: {
      type: String,
      enum: ["seattle", "boston", "other"],
      default: "other",
      lowercase: true,
      trim: true,
    },
    startDate: {
      type: Date,
      required: [true, "Tournament start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "Tournament end date is required"],
    },
    registrationStartDate: {
      type: Date,
      default: null,
    },
    registrationEndDate: {
      type: Date,
      default: null,
    },
    entryFee: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    venueDetails: {
      type: String,
      trim: true,
      default: "",
    },
    rules: {
      type: String,
      trim: true,
      default: "",
    },
    badgeText: {
      type: String,
      trim: true,
      default: "",
    },
    logoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    bannerUrl: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["upcoming", "in_progress", "completed"],
      default: "upcoming",
    },
    timeline: {
      entryOpens: { type: Date, default: null },
      closingDeadline: { type: Date, default: null },
      withdrawalDeadline: { type: Date, default: null },
      startTournament: { type: Date, default: null },
      endTournament: { type: Date, default: null },
      drawPostingDate: { type: Date, default: null },
      schedulePostingDate: { type: Date, default: null },
    },
    organization: {
      name: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
    },
    venue: {
      name: { type: String, trim: true, default: "" },
      address: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      zipCode: { type: String, trim: true, default: "" },
      country: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
    },
    contact: {
      name: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, default: "" },
    },
    pricing: {
      firstEventFee: { type: Number, default: null },
      additionalEventFee: { type: Number, default: null },
      currency: { type: String, default: "USD" },
    },
    participationLimit: {
      maxTotal: { type: Number, default: null },
      maxSingles: { type: Number, default: null },
      maxDoubles: { type: Number, default: null },
      maxMixed: { type: Number, default: null },
    },
    regulations: {
      fullText: { type: String, default: "" },
      datesText: { type: String, default: "" },
      locationText: { type: String, default: "" },
      prizeText: { type: String, default: "" },
      scheduleText: { type: String, default: "" },
      entryDeadlineText: { type: String, default: "" },
      withdrawalDeadlineText: { type: String, default: "" },
      drawPostingText: { type: String, default: "" },
      schedulePostingText: { type: String, default: "" },
      participationLimitText: { type: String, default: "" },
      formatText: { type: String, default: "" },
      rulesText: { type: String, default: "" },
      entryFeesText: { type: String, default: "" },
      ageEligibilityText: { type: String, default: "" },
      entryFeesCoverText: { type: String, default: "" },
      sponsorsText: { type: String, default: "" },
      parkingText: { type: String, default: "" },
      waiverText: { type: String, default: "" },
    },
    eventIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "League",
      },
    ],
    playerRegistrations: [playerRegistrationSchema],
    favoritedByUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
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
  },
  {
    collection: "tournaments",
    timestamps: true,
  },
);

module.exports = mongoose.model("Tournament", tournamentSchema);
