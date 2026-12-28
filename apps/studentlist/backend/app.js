'use strict';

const express = require('express');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { loadEnv } = require('./config/env');
const { createCorsMiddleware } = require('./config/cors');
const studentRoutes = require('./routes/studentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { createRateLimiter } = require('./middleware/rateLimit');
const { errorHandler } = require('./errors/errorHandler');
const { MESSAGES } = require('./constants/http');
const { logger } = require('./utils/logger');

/**
 * Express application factory (no listen).
 * Used by local server.js and Vercel api/index.js.
 */
function createApp() {
  const env = loadEnv();
  const app = express();

  app.set('trust proxy', 1);
  app.set('env', env);

  connectDB();

  app.use(
    createCorsMiddleware({
      clientOrigin: env.CLIENT_ORIGIN,
      isVercel: env.VERCEL,
    })
  );

  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(
    '/api',
    createRateLimiter({
      windowMs: 60_000,
      max: 90,
      message: 'Too many requests from this IP. Please slow down.',
    })
  );

  app.get('/api/health', async (_req, res) => {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
      success: dbReady,
      message: dbReady ? 'Student List API is running' : 'API up, database not ready',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/students', studentRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: MESSAGES.ROUTE_NOT_FOUND,
    });
  });

  app.use(errorHandler);

  logger.info('App initialized', { vercel: env.VERCEL, nodeEnv: env.NODE_ENV });

  return app;
}

module.exports = { createApp };
