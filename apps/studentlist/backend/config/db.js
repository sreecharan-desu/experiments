'use strict';

const mongoose = require('mongoose');
const { logger } = require('../utils/logger');

let connecting = null;
let indexesSynced = false;

async function dedupePhotoSubmissions(DownloadLog) {
  const dups = await DownloadLog.aggregate([
    { $match: { photo_url: { $gt: '' } } },
    { $sort: { downloaded_at: -1 } },
    {
      $group: {
        _id: '$admission_number',
        keep: { $first: '$_id' },
        all: { $push: '$_id' },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ]);

  let removed = 0;
  for (const row of dups) {
    const drop = row.all.filter((id) => String(id) !== String(row.keep));
    if (!drop.length) continue;
    const result = await DownloadLog.deleteMany({ _id: { $in: drop } });
    removed += result.deletedCount || 0;
  }
  if (removed) {
    logger.info('Deduped photo submissions', { removed, groups: dups.length });
  }
}

async function syncIndexes() {
  if (indexesSynced) return;
  const Student = require('../models/Student');
  const DownloadLog = require('../models/DownloadLog');

  await dedupePhotoSubmissions(DownloadLog);
  await Promise.all([Student.syncIndexes(), DownloadLog.syncIndexes()]);
  indexesSynced = true;
  logger.info('MongoDB indexes synced');
}

/**
 * Connect to MongoDB with a small pool suited to Vercel Fluid/serverless.
 * Local: hard-fail. Vercel: soft-fail + retry on later requests.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    if (!indexesSynced) {
      syncIndexes().catch((error) => {
        logger.error('MongoDB index sync failed', { message: error.message });
      });
    }
    return true;
  }
  if (connecting) return connecting;

  if (!process.env.MONGODB_URI) {
    logger.error('MONGODB_URI is not set');
    if (!process.env.VERCEL) process.exit(1);
    return false;
  }

  connecting = (async () => {
    try {
      const conn = await mongoose.connect(process.env.MONGODB_URI, {
        maxPoolSize: 10,
        minPoolSize: 0,
        maxIdleTimeMS: 60_000,
        serverSelectionTimeoutMS: 8_000,
        socketTimeoutMS: 45_000,
        heartbeatFrequencyMS: 10_000,
        retryWrites: true,
      });
      logger.info('MongoDB connected', { host: conn.connection.host });
      syncIndexes().catch((error) => {
        logger.error('MongoDB index sync failed', { message: error.message });
      });
      return true;
    } catch (error) {
      logger.error('MongoDB connection failed', { message: error.message });
      connecting = null;
      if (!process.env.VERCEL) process.exit(1);
      return false;
    }
  })();

  return connecting;
};

module.exports = connectDB;
