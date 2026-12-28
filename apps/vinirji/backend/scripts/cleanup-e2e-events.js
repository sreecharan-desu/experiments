#!/usr/bin/env node
/**
 * Remove leagues created by e2e scripts (names containing "[e2e").
 *
 * Usage: node scripts/cleanup-e2e-events.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const League = require("../models/League");

(async () => {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is not set");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const matches = await League.find({ leagueName: /\[e2e/i }).select("leagueName").lean();
  const { deletedCount } = await League.deleteMany({ leagueName: /\[e2e/i });
  await mongoose.disconnect();

  if (!deletedCount) {
    console.log("No e2e test events found.");
    return;
  }

  console.log(`Removed ${deletedCount} e2e test event(s):`);
  matches.forEach((row) => console.log(`  · ${row.leagueName}`));
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
