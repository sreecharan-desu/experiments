'use strict';

require('dotenv').config();

const { createApp } = require('./app');
const { loadEnv } = require('./config/env');
const { logger } = require('./utils/logger');

const app = createApp();
const env = loadEnv();

if (!env.VERCEL) {
  app.listen(env.PORT, () => {
    logger.info(`Server listening on http://localhost:${env.PORT}`);
    logger.info(`Health check: http://localhost:${env.PORT}/api/health`);
  });
}

module.exports = app;
