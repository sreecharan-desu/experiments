'use strict';

const archiver = require('archiver');
const PDFDocument = require('pdfkit');
const Student = require('../models/Student');
const DownloadLog = require('../models/DownloadLog');
const { examForStudent } = require('../data/hallTicketExam');
const {
  buildHallTicketPdfBuffer,
  streamHallTicketPdf,
  paintHallTicket,
} = require('./hallTicketPdf');
const { ACADEMIC } = require('../constants/http');
const { logger } = require('../utils/logger');

// Vercel function: maxDuration 300s / 1024MB — full-batch print (~500 tickets).
const TICKET_ZIP_MAX = 1000;
const FETCH_CONCURRENCY = 12;
const PHOTO_TIMEOUT_MS = 12_000;

function uniqueLatestSubmissions(rows) {
  // Caller sorts newest-first; first sighting of each admission wins.
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    const id = String(row.admission_number || '').trim().toUpperCase();
    if (!id || seen.has(id) || !row.photo_url) continue;
    seen.add(id);
    out.push({ ...row, admission_number: id });
  }
  return out;
}

/** A–Z by student name, then admission number (stable for ZIP / print order). */
function sortSubmissionsAlphabetically(submissions) {
  return [...submissions].sort((a, b) => {
    const nameCmp = String(a.student_name || '')
      .localeCompare(String(b.student_name || ''), undefined, { sensitivity: 'base' });
    if (nameCmp !== 0) return nameCmp;
    return String(a.admission_number || '').localeCompare(String(b.admission_number || ''));
  });
}

async function fetchPhotoBuffer(url) {
  if (!/^https:\/\/res\.cloudinary\.com\//.test(String(url || ''))) {
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PHOTO_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Photo fetch failed (${response.status})`);
    }
    return Buffer.from(await response.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

async function mapPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let next = 0;

  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }

  const runners = Array.from(
    { length: Math.min(concurrency, Math.max(items.length, 1)) },
    () => run()
  );
  await Promise.all(runners);
  return results;
}

async function loadStudentsByAdmission(ids) {
  if (!ids.length) return new Map();
  const students = await Student.find({ admission_number: { $in: ids } })
    .select('admission_number name section department year track')
    .lean();
  return new Map(students.map((s) => [s.admission_number, s]));
}

function examCacheKey(student) {
  return String(student.department || student.branch || '').trim().toUpperCase();
}

function getExamCached(student, cache) {
  const key = examCacheKey(student) || '_';
  if (cache.has(key)) return cache.get(key);
  const exam = examForStudent(student);
  cache.set(key, exam);
  return exam;
}

async function buildOneTicketPdf(submission, studentById, examCache) {
  const student = studentById.get(submission.admission_number);
  if (!student) {
    const error = new Error(`Student ${submission.admission_number} not found`);
    error.code = 'STUDENT_MISSING';
    throw error;
  }

  let exam;
  try {
    exam = getExamCached(student, examCache);
  } catch (error) {
    error.code = 'EXAM_MISSING';
    throw error;
  }

  const photo = await fetchPhotoBuffer(submission.photo_url);
  if (!photo) {
    const error = new Error(`No photo for ${submission.admission_number}`);
    error.code = 'PHOTO_MISSING';
    throw error;
  }

  const buffer = await buildHallTicketPdfBuffer(student, {
    photo,
    exam,
    includeCoeSignature: true,
  });
  return {
    admission_number: submission.admission_number,
    filename: `hall-ticket-${submission.admission_number}.pdf`,
    buffer,
  };
}

async function prepareTicketSubmissions(rows) {
  let submissions = uniqueLatestSubmissions(rows);
  if (!submissions.length) {
    const error = new Error('No photo submissions match these filters.');
    error.statusCode = 404;
    throw error;
  }
  if (submissions.length > TICKET_ZIP_MAX) {
    const error = new Error(
      `Too many tickets (${submissions.length}). Filter by section or date, then download again (max ${TICKET_ZIP_MAX}).`
    );
    error.statusCode = 400;
    throw error;
  }

  const studentById = await loadStudentsByAdmission(
    submissions.map((s) => s.admission_number)
  );
  const examCache = new Map();

  // A–Z by roster name (fallback: DownloadLog name), then admission number.
  submissions = sortSubmissionsAlphabetically(
    submissions.map((row) => ({
      ...row,
      student_name:
        studentById.get(row.admission_number)?.name || row.student_name || '',
    }))
  );

  return { submissions, studentById, examCache };
}

/**
 * One continuous A4 PDF — one student per page (Original + Duplicate) for print shops.
 */
async function streamMergedHallTickets(res, rows) {
  const { submissions, studentById, examCache } = await prepareTicketSubmissions(rows);
  const stamp = new Date().toISOString().slice(0, 10);

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="hall-tickets-print-az-${stamp}.pdf"`
  );

  const doc = new PDFDocument({
    size: 'A4',
    margin: 0,
    autoFirstPage: false,
    info: {
      Title: 'Hall Tickets — print set (A–Z)',
      Author: ACADEMIC.AUTHOR,
    },
  });

  let settled = false;
  const done = new Promise((resolve, reject) => {
    doc.on('error', (error) => {
      logger.error('Merged hall ticket PDF error', { message: error.message });
      if (!settled) {
        settled = true;
        reject(error);
      }
    });
    res.on('finish', () => {
      if (!settled) {
        settled = true;
        resolve(true);
      }
    });
    res.on('close', () => {
      if (!settled && !res.writableEnded) {
        settled = true;
        resolve(false);
      }
    });
  });

  doc.pipe(res);

  // Prefetch photos concurrently, then paint in A–Z order (keeps print PDF under the time budget).
  const photos = await mapPool(submissions, FETCH_CONCURRENCY, async (submission) => {
    try {
      return await fetchPhotoBuffer(submission.photo_url);
    } catch (error) {
      logger.error('Merged hall ticket photo fetch failed', {
        admission_number: submission.admission_number,
        message: error.message,
      });
      return null;
    }
  });

  let painted = 0;
  for (let i = 0; i < submissions.length; i += 1) {
    const submission = submissions[i];
    const student = studentById.get(submission.admission_number);
    if (!student) {
      logger.error('Merged hall ticket skipped', {
        admission_number: submission.admission_number,
        code: 'STUDENT_MISSING',
      });
      continue;
    }

    let exam;
    try {
      exam = getExamCached(student, examCache);
    } catch (error) {
      logger.error('Merged hall ticket skipped', {
        admission_number: submission.admission_number,
        message: error.message,
        code: 'EXAM_MISSING',
      });
      continue;
    }

    const photo = photos[i];
    photos[i] = null;
    if (!photo) {
      logger.error('Merged hall ticket skipped', {
        admission_number: submission.admission_number,
        code: 'PHOTO_MISSING',
      });
      continue;
    }

    doc.addPage({ size: 'A4', margin: 0 });
    paintHallTicket(doc, student, {
      photo,
      exam,
      includeCoeSignature: true,
      measureCache: examCache,
    });
    painted += 1;
  }

  if (!painted) {
    const error = new Error('Could not build any hall ticket PDFs for these submissions.');
    error.statusCode = 502;
    if (!res.headersSent) throw error;
    res.destroy(error);
    throw error;
  }

  doc.end();
  await done;
  return true;
}

/**
 * Stream one ticket PDF, or a ZIP built concurrently and appended as each PDF finishes
 * (low peak memory vs buffering every ticket first).
 */
async function streamSubmissionTickets(res, rows) {
  const { submissions, studentById, examCache } = await prepareTicketSubmissions(rows);

  if (submissions.length === 1) {
    const submission = submissions[0];
    const student = studentById.get(submission.admission_number);
    if (!student) {
      const error = new Error(`Student ${submission.admission_number} not found`);
      error.statusCode = 404;
      throw error;
    }
    const exam = getExamCached(student, examCache);
    const photo = await fetchPhotoBuffer(submission.photo_url);
    if (!photo) {
      const error = new Error('Could not load the submitted photo.');
      error.statusCode = 502;
      throw error;
    }
    return streamHallTicketPdf(res, student, {
      photo,
      exam,
      includeCoeSignature: true,
    });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="hall-tickets-az-${stamp}.zip"`
  );

  // PDFs are already compressed — store without re-deflating (faster CPU, same size).
  const archive = archiver('zip', { store: true });
  let archiveFailed = false;

  const archiveDone = new Promise((resolve, reject) => {
    archive.on('error', (error) => {
      archiveFailed = true;
      logger.error('Hall ticket ZIP error', { message: error.message });
      reject(error);
    });
    archive.on('end', () => resolve(true));
  });

  archive.pipe(res);

  // Build concurrently, but append to the ZIP in alphabetical index order.
  const ready = new Array(submissions.length);
  let nextToAppend = 0;
  let appended = 0;

  function flushReady() {
    while (!archiveFailed && nextToAppend < ready.length && ready[nextToAppend]) {
      const ticket = ready[nextToAppend];
      ready[nextToAppend] = null;
      nextToAppend += 1;
      if (!ticket.buffer) continue;
      // Zero-padded index keeps explorer / unzip listing in A–Z order.
      const orderPrefix = String(appended + 1).padStart(3, '0');
      const safeName = String(ticket.student_name || ticket.admission_number)
        .replace(/[^\w\s.-]+/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .slice(0, 40);
      const filename = `${orderPrefix}-${safeName || ticket.admission_number}-${ticket.admission_number}.pdf`;
      archive.append(ticket.buffer, { name: filename });
      appended += 1;
      ticket.buffer = null;
    }
  }

  await mapPool(submissions, FETCH_CONCURRENCY, async (submission, index) => {
    if (archiveFailed) return null;
    try {
      const ticket = await buildOneTicketPdf(submission, studentById, examCache);
      if (!ticket || archiveFailed) {
        ready[index] = { buffer: null, admission_number: submission.admission_number };
        flushReady();
        return null;
      }
      const student = studentById.get(submission.admission_number);
      ready[index] = {
        ...ticket,
        student_name: student?.name || submission.student_name || '',
      };
      flushReady();
      return true;
    } catch (error) {
      logger.error('Bulk hall ticket skipped', {
        admission_number: submission.admission_number,
        message: error.message,
        code: error.code,
      });
      // Placeholder so later indices can still flush in order.
      ready[index] = { buffer: null, admission_number: submission.admission_number };
      flushReady();
      return null;
    }
  });

  flushReady();

  if (!appended) {
    const error = new Error('Could not build any hall ticket PDFs for these submissions.');
    error.statusCode = 502;
    if (!res.headersSent) throw error;
    res.destroy(error);
    throw error;
  }

  await archive.finalize();
  await archiveDone;
  return true;
}

/**
 * Build one hall-ticket PDF for an admission number that has a photo on file.
 */
async function buildTicketPdfByAdmission(admissionNumber) {
  const id = String(admissionNumber || '')
    .trim()
    .toUpperCase();
  if (!id) {
    const error = new Error('Admission number required.');
    error.statusCode = 400;
    throw error;
  }

  const row = await DownloadLog.findOne({
    admission_number: id,
    photo_url: { $gt: '' },
  })
    .sort({ downloaded_at: -1 })
    .select('admission_number student_name section photo_url downloaded_at')
    .lean();

  if (!row?.photo_url) {
    const error = new Error(`No photo submission for ${id}.`);
    error.statusCode = 404;
    throw error;
  }

  const studentById = await loadStudentsByAdmission([id]);
  const examCache = new Map();
  try {
    return await buildOneTicketPdf(row, studentById, examCache);
  } catch (error) {
    error.statusCode = error.statusCode || 502;
    throw error;
  }
}

async function streamSingleHallTicket(res, admissionNumber) {
  const ticket = await buildTicketPdfByAdmission(admissionNumber);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${ticket.filename}"`
  );
  res.status(200).send(ticket.buffer);
  return true;
}

module.exports = {
  TICKET_ZIP_MAX,
  uniqueLatestSubmissions,
  sortSubmissionsAlphabetically,
  streamSubmissionTickets,
  streamMergedHallTickets,
  buildTicketPdfByAdmission,
  streamSingleHallTicket,
};
