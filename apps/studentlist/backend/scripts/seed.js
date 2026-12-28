'use strict';

/**
 * Seed Script — imports students from data/students.json into MongoDB.
 *
 * Usage:
 *   npm run seed
 *   npm run seed:reset
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const { deriveYear, deriveTrack } = require('../utils/deriveStudentMeta');

const DEFAULT_TRACK = (process.env.DEFAULT_TRACK || 'MPC').toUpperCase();

async function seed() {
  const reset = process.argv.includes('--reset');

  console.log('Connecting to MongoDB…');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log('Connected:', mongoose.connection.host);

  const db = mongoose.connection.db;
  const col = db.collection('students');

  if (reset) {
    console.log('Dropping students collection…');
    try {
      await col.drop();
      console.log('Collection dropped.');
    } catch (e) {
      if (e.code === 26) {
        console.log('Collection did not exist (fresh start).');
      } else {
        throw e;
      }
    }
  } else {
    try {
      await col.dropIndex('studentId_1');
      console.log('Dropped stale studentId_1 index.');
    } catch {
      // OK
    }
  }

  const dataPath = path.join(__dirname, '../data/students.json');
  const rawData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  console.log(`Loaded ${rawData.length} records from students.json`);

  const now = new Date();
  const students = rawData.map((s) => {
    const admNum = s.admission_number?.trim().toUpperCase();
    return {
      s_no: s.s_no,
      name: s.name?.trim().toUpperCase(),
      gender: s.gender?.trim().toUpperCase(),
      admission_number: admNum,
      section: s.section?.trim() || '',
      department: String(s.department || s.branch || 'PUC').trim(),
      year: deriveYear(admNum),
      track: deriveTrack(s, DEFAULT_TRACK),
      updatedAt: now,
    };
  });

  await col.createIndex({ admission_number: 1 }, { unique: true });

  const ops = students.map((s) => {
    const set = {
      s_no: s.s_no,
      name: s.name,
      section: s.section,
      department: s.department,
      year: s.year,
      track: s.track,
      updatedAt: s.updatedAt,
    };
    if (s.gender) set.gender = s.gender;

    return {
      updateOne: {
        filter: { admission_number: s.admission_number },
        update: {
          $set: set,
          $setOnInsert: {
            admission_number: s.admission_number,
            createdAt: now,
          },
        },
        upsert: true,
      },
    };
  });

  console.log('Running bulk upsert…');
  const result = await col.bulkWrite(ops, { ordered: false });

  const trackCounts = students.reduce((acc, s) => {
    acc[s.track] = (acc[s.track] || 0) + 1;
    return acc;
  }, {});
  const yearCounts = students.reduce((acc, s) => {
    acc[s.year] = (acc[s.year] || 0) + 1;
    return acc;
  }, {});

  console.log('\nSeed complete!');
  console.log(`  Upserted: ${result.upsertedCount}`);
  console.log(`  Modified: ${result.modifiedCount}`);
  console.log(`  Matched: ${result.matchedCount}`);
  console.log('  Years:', yearCounts);
  console.log('  Tracks:', trackCounts);

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
