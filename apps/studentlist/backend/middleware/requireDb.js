'use strict';

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { MESSAGES } = require('../constants/http');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requireDb(req, res, next) {
  if (mongoose.connection.readyState === 1) {
    return next();
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const ok = await connectDB();
    if (ok && mongoose.connection.readyState === 1) {
      return next();
    }
    await sleep(150 * (attempt + 1));
  }

  return res.status(503).json({
    success: false,
    message: MESSAGES.DB_UNAVAILABLE,
  });
}

module.exports = { requireDb };
