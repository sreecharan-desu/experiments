'use strict';

const { logger } = require('../utils/logger');
const { MESSAGES } = require('../constants/http');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err?.message?.startsWith('CORS blocked')) {
    return res.status(403).json({
      success: false,
      message: MESSAGES.ORIGIN_BLOCKED,
    });
  }

  const status = err.statusCode || 500;
  const message =
    err.isOperational && err.message
      ? err.message
      : status >= 500
        ? 'Internal server error.'
        : err.message || 'Request failed.';

  if (status >= 500) {
    logger.error('Unhandled error', {
      message: err.message,
      stack: err.stack,
      code: err.code,
    });
  }

  return res.status(status).json({
    success: false,
    message,
  });
}

module.exports = { errorHandler };
