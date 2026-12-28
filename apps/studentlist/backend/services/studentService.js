'use strict';

const Student = require('../models/Student');
const DownloadLog = require('../models/DownloadLog');
const { formatYearLabel } = require('../data/subjects');
const { EXAM_BASE, examForStudent } = require('../data/hallTicketExam');
const { AppError } = require('../errors/AppError');
const { MESSAGES } = require('../constants/http');
const { logger } = require('../utils/logger');
const { createUploadToken } = require('../utils/uploadToken');

function toPublicStudent(student, submission = null, { uploadToken = null } = {}) {
  const branch = String(student.department || '').trim();
  const isHallTicket = branch && branch !== 'PUC';
  const alreadySubmitted = Boolean(submission?.photo_url);
  const result = {
    admission_number: student.admission_number,
    name: student.name,
    section: student.section || '',
    department: branch || 'PUC',
    year: isHallTicket ? EXAM_BASE.yearSem : formatYearLabel(student.year),
    track: isHallTicket ? EXAM_BASE.academicYear : student.track || 'MPC',
    // Status only — never expose photo URLs publicly.
    alreadySubmitted,
    submittedAt: submission?.downloaded_at || null,
    // Short-lived submit capability; omit when already locked.
    uploadToken: alreadySubmitted ? null : uploadToken,
  };

  if (isHallTicket) {
    try {
      const exam = examForStudent(student);
      result.exam = {
        university: exam.university,
        established: exam.established,
        campus: exam.campus,
        web: exam.web,
        email: exam.email,
        examTitle: exam.examTitle,
        yearSem: exam.yearSem,
        academicYear: exam.academicYear,
        branch: exam.branch,
        timings: exam.timings || '',
        subjects: exam.subjects,
      };
    } catch (error) {
      logger.error('Hall ticket exam missing', { message: error.message, branch });
    }
  }

  return result;
}

async function findByAdmissionNumber(admissionNumber, { publicOnly = false } = {}) {
  const id = String(admissionNumber || '').trim().toUpperCase();
  const query = Student.findOne({ admission_number: id });

  if (publicOnly) {
    query.select('admission_number name section department year track').lean();
  }

  const student = await query;
  if (!student) {
    throw new AppError(MESSAGES.NOT_FOUND, 404, 'STUDENT_NOT_FOUND');
  }
  return student;
}

async function findPhotoSubmission(admissionNumber) {
  const id = String(admissionNumber || '').trim().toUpperCase();
  return DownloadLog.findOne({
    admission_number: id,
    photo_url: { $gt: '' },
  })
    .select('admission_number downloaded_at photo_url -_id')
    .lean();
}

async function getPublicStudent(admissionNumber) {
  const student = await findByAdmissionNumber(admissionNumber, { publicOnly: true });
  const submission = await findPhotoSubmission(student.admission_number);
  const uploadToken = createUploadToken(student.admission_number);
  return toPublicStudent(student, submission, { uploadToken });
}

/**
 * Photo submit: one photo row per admission. Refuses overwrite while a photo
 * is already on file (admin unlock deletes the row to allow a new submit).
 */
async function upsertPhotoSubmission({ student, ipAddress, photoUrl }) {
  const admission = student.admission_number;
  const now = new Date();

  const existing = await findPhotoSubmission(admission);
  if (existing?.photo_url) {
    throw new AppError(MESSAGES.ALREADY_SUBMITTED, 409, 'ALREADY_SUBMITTED');
  }

  try {
    await DownloadLog.findOneAndUpdate(
      { admission_number: admission, photo_url: { $gt: '' } },
      {
        $set: {
          student_name: student.name,
          section: student.section || '',
          ip_address: ipAddress,
          photo_url: photoUrl,
          downloaded_at: now,
        },
        $setOnInsert: { admission_number: admission },
      },
      { upsert: true, new: true, sort: { downloaded_at: -1 } }
    );
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(MESSAGES.ALREADY_SUBMITTED, 409, 'ALREADY_SUBMITTED');
    }
    logger.error('DownloadLog write failed', { message: err.message });
    throw new AppError('Could not save the photo submission.', 500, 'SUBMIT_SAVE_FAILED');
  }
}

async function logDownload({ student, ipAddress, photoUrl }) {
  if (photoUrl) {
    return upsertPhotoSubmission({ student, ipAddress, photoUrl });
  }

  try {
    await DownloadLog.create({
      admission_number: student.admission_number,
      student_name: student.name,
      section: student.section || '',
      ip_address: ipAddress,
      photo_url: '',
      downloaded_at: new Date(),
    });
  } catch (err) {
    logger.error('DownloadLog write failed', { message: err.message });
  }
}

async function unlockPhotoSubmission(admissionNumber) {
  const id = String(admissionNumber || '').trim().toUpperCase();
  const result = await DownloadLog.deleteMany({
    admission_number: id,
    photo_url: { $gt: '' },
  });
  return result.deletedCount || 0;
}

module.exports = {
  toPublicStudent,
  findByAdmissionNumber,
  findPhotoSubmission,
  getPublicStudent,
  logDownload,
  upsertPhotoSubmission,
  unlockPhotoSubmission,
};
