'use strict';

const studentService = require('../services/studentService');
const { streamRegistrationPdf } = require('../services/pdfService');
const { uploadStudentPhoto } = require('../services/cloudinary');
const { readPhotoSubmission } = require('../utils/readPhotoUpload');
const { verifyUploadToken } = require('../utils/uploadToken');
const { AppError } = require('../errors/AppError');
const { MESSAGES } = require('../constants/http');
const { logger } = require('../utils/logger');
const { loadEnv } = require('../config/env');

function truthy(value) {
  const v = String(value ?? '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes' || v === 'on';
}

const getStudentById = async (req, res) => {
  try {
    const data = await studentService.getPublicStudent(req.params.studentId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('getStudentById error', { message: error.message });
    return res.status(500).json({ success: false, message: MESSAGES.FETCH_ERROR });
  }
};

const downloadStudentPDF = async (req, res) => {
  try {
    const student = await studentService.findByAdmissionNumber(req.params.studentId);
    const { ACADEMIC_YEAR } = loadEnv();

    const ok = await streamRegistrationPdf(res, student, {
      academicYear: ACADEMIC_YEAR,
    });

    if (ok) {
      await studentService.logDownload({
        student,
        ipAddress: req.ip || req.socket?.remoteAddress,
      });
    }
  } catch (error) {
    if (error instanceof AppError) {
      if (!res.headersSent) {
        return res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
      }
      return;
    }
    logger.error('downloadStudentPDF error', { message: error.message });
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: MESSAGES.PDF_ERROR });
    }
  }
};

const submitHallTicket = async (req, res) => {
  try {
    const studentId = String(req.params.studentId || '').trim().toUpperCase();
    const { photo, fields } = await readPhotoSubmission(req);
    const confirmId = String(fields.confirmId || fields.confirm_id || '')
      .trim()
      .toUpperCase();
    const declared = truthy(fields.declaration ?? fields.declared);
    const uploadToken = String(fields.uploadToken || fields.upload_token || '').trim();

    if (!confirmId || confirmId !== studentId) {
      throw new AppError(MESSAGES.IDS_MISMATCH, 400, 'IDS_MISMATCH');
    }
    if (!declared) {
      throw new AppError(MESSAGES.DECLARATION_REQUIRED, 400, 'DECLARATION_REQUIRED');
    }
    if (!uploadToken) {
      throw new AppError(MESSAGES.UPLOAD_TOKEN_REQUIRED, 401, 'UPLOAD_TOKEN_REQUIRED');
    }
    if (!verifyUploadToken(uploadToken, studentId)) {
      throw new AppError(MESSAGES.UPLOAD_TOKEN_INVALID, 401, 'UPLOAD_TOKEN_INVALID');
    }

    const student = await studentService.findByAdmissionNumber(studentId);
    // Refuse before uploading so a locked student doesn't leave an orphan image on Cloudinary.
    const existing = await studentService.findPhotoSubmission(student.admission_number);
    if (existing?.photo_url) {
      throw new AppError(MESSAGES.ALREADY_SUBMITTED, 409, 'ALREADY_SUBMITTED');
    }
    const uploaded = await uploadStudentPhoto(photo, student.admission_number);

    await studentService.upsertPhotoSubmission({
      student,
      ipAddress: req.ip || req.socket?.remoteAddress,
      photoUrl: uploaded.url,
    });

    return res.status(200).json({
      success: true,
      message: 'Photo submitted. It is now locked on your hall ticket.',
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    if (error instanceof AppError || error.statusCode) {
      if (!res.headersSent) {
        return res.status(statusCode).json({
          success: false,
          message: error.message,
          code: error.code || undefined,
        });
      }
      return;
    }
    logger.error('submitHallTicket error', { message: error.message });
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Could not submit the photo.' });
    }
  }
};

module.exports = { getStudentById, downloadStudentPDF, submitHallTicket };
