const express = require('express');
const router = express.Router();
const {
  getStudentById,
  downloadStudentPDF,
  submitHallTicket,
} = require('../controllers/studentController');
const { validateStudentId } = require('../middleware/validateStudentId');
const { requireDb } = require('../middleware/requireDb');
const { createRateLimiter } = require('../middleware/rateLimit');

/**
 * Student Routes
 *
 * GET  /api/students/:studentId               → Public lookup (rate-limited)
 * GET  /api/students/:studentId/download      → Registration PDF (unchanged)
 * POST /api/students/:studentId/hall-ticket   → Save the passport photo
 */

const lookupLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 30,
  message: 'Too many lookups. Please wait a minute and try again.',
});

const downloadLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 8,
  message: 'Too many attempts. Please wait a minute and try again.',
});

// More specific path first so :studentId never swallows /download
router.post(
  '/:studentId/hall-ticket',
  requireDb,
  validateStudentId,
  downloadLimiter,
  submitHallTicket
);

router.get(
  '/:studentId/download',
  requireDb,
  validateStudentId,
  downloadLimiter,
  downloadStudentPDF
);

router.get(
  '/:studentId',
  requireDb,
  validateStudentId,
  lookupLimiter,
  getStudentById
);

module.exports = router;
