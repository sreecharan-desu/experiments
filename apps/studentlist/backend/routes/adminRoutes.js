'use strict';

const express = require('express');
const { listDownloads, unlockSubmission } = require('../controllers/adminController');
const { streamAdminTicket } = require('../controllers/adminTicketView');
const { showLogin, login, logout } = require('../controllers/adminAuthController');
const { requireDb } = require('../middleware/requireDb');
const { requireAdminAuth } = require('../middleware/adminAuth');
const { requireCsrf } = require('../middleware/requireCsrf');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const adminLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 40,
  message: 'Too many admin requests. Please wait a minute.',
});

const loginLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 12,
  message: 'Too many login attempts. Please wait a minute.',
});

const formBody = express.urlencoded({ extended: false, limit: '8kb' });

router.get('/login', loginLimiter, showLogin);
router.post('/login', loginLimiter, formBody, login);
router.get('/logout', logout);

/**
 * GET /api/admin/downloads
 * Requires admin session cookie.
 * Optional:
 *   ?format=html | gallery | images | pending | json | excel | zip | tickets | print
 *   ?page=1&limit=200&section=&admission_number=
 */
router.get('/downloads', requireDb, requireAdminAuth, adminLimiter, listDownloads);

/** GET /api/admin/ticket/:admissionNumber — single hall-ticket PDF (inline). */
router.get(
  '/ticket/:admissionNumber',
  requireDb,
  requireAdminAuth,
  adminLimiter,
  streamAdminTicket
);

/** POST unlock — CSRF-protected; GET mutations are not allowed. */
router.post(
  '/unlock',
  requireDb,
  requireAdminAuth,
  adminLimiter,
  formBody,
  requireCsrf,
  unlockSubmission
);

module.exports = router;
