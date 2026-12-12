import { createServer } from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { logger } from './utils/logger.js';
import { initializeSocketIO } from './socket/index.js';

async function start() {
  try {
    await connectDB();
    logger.info('Connected to MongoDB');

    const httpServer = createServer(app);
    initializeSocketIO(httpServer);
    logger.info('Socket.io gateway initialized');

    httpServer.listen(env.PORT, () => {
      logger.info(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
      logger.info(`API Documentation: http://localhost:${env.PORT}/api/docs`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
