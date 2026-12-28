'use strict';

const { ADMISSION_RE, ADMISSION_FORMAT_MESSAGE } = require('../constants/admission');

function validateStudentId(req, res, next) {
  const raw = String(req.params.studentId || '')
    .trim()
    .toUpperCase();

  if (!ADMISSION_RE.test(raw)) {
    return res.status(400).json({
      success: false,
      message: ADMISSION_FORMAT_MESSAGE,
    });
  }

  req.params.studentId = raw;
  return next();
}

module.exports = { validateStudentId };
