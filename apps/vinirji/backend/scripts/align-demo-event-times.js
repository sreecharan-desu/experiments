#!/usr/bin/env node
/**
 * Move existing demo mixers onto legitimate times (no wipe).
 * Live = started ~20 minutes ago, ends in ~40 minutes.
 * Past = last Saturday 8:00 PM local, already finished (scoring locked).
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const League = require("../models/League");

const atLocal = (base, addDays, hours, minutes) => {
  const date = new Date(base);
  date.setDate(date.getDate() + addDays);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const liveStart = new Date(Date.now() - 20 * 60 * 1000);
  const liveEnd = new Date(liveStart.getTime() + 60 * 60 * 1000);
  const liveRegStart = new Date(liveStart.getTime() - 7 * 24 * 60 * 60 * 1000);
  const liveRegEnd = new Date(liveStart.getTime() - 15 * 60 * 1000);

  const now = new Date();
  const back = (now.getDay() - 6 + 7) % 7 || 7;
  const pastStart = atLocal(now, -back, 20, 0);
  const pastEnd = new Date(pastStart.getTime() + 60 * 60 * 1000);
  const pastRegStart = new Date(pastStart.getTime() - 7 * 24 * 60 * 60 * 1000);
  const pastRegEnd = new Date(pastStart.getTime() - 15 * 60 * 1000);

  const live = await League.findOne({
    leagueName: /Doubles Mixer/,
    groupsGenerated: true,
    status: { $ne: "completed" },
  }).sort({ createdAt: -1 });

  const past = await League.findOne({
    leagueName: /Completed Doubles Mixer/,
    groupsGenerated: true,
  }).sort({ createdAt: -1 });

  if (live) {
    live.eventDateTime = liveStart;
    live.tournamentStartDate = liveStart;
    live.tournamentEndDate = liveEnd;
    live.registrationStartDate = liveRegStart;
    live.registrationEndDate = liveRegEnd;
    live.registrationStatus = "closed";
    live.status = "in_progress";
    live.durationMinutes = 60;
    await live.save();
    console.log(`Live ${live._id} ${live.leagueName}`);
    console.log(`  ${liveStart.toString()} → ${liveEnd.toString()}`);
  } else {
    console.log("No live mixer found");
  }

  if (past && (!live || String(past._id) !== String(live._id))) {
    past.eventDateTime = pastStart;
    past.tournamentStartDate = pastStart;
    past.tournamentEndDate = pastEnd;
    past.registrationStartDate = pastRegStart;
    past.registrationEndDate = pastRegEnd;
    past.registrationStatus = "closed";
    past.status = "completed";
    past.durationMinutes = 60;
    await past.save();
    console.log(`Past ${past._id} ${past.leagueName}`);
    console.log(`  ${pastStart.toString()} → ${pastEnd.toString()}`);
  }

  await mongoose.disconnect();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
