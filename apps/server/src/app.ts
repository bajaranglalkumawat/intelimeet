import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { swaggerDocument } from './docs/swagger.js';
import { sendResponse } from './utils/response.js';

export const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false, // Allow inline styles and script loading for local dev/swagger
  }),
);

app.use(
  cors({
    origin:
      env.NODE_ENV === 'production'
        ? [env.FRONTEND_URL]
        : [env.FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { success: false, message: 'Too many requests, please try again later.', errorCode: 'TOO_MANY_REQUESTS' },
});
app.use('/api', limiter);

// Health check
app.get('/health', (_req, res) => {
  sendResponse(res, 200, { status: 'OK', timestamp: new Date().toISOString() }, 'System healthy');
});

app.get('/health/ready', (_req, res) => {
  const checks = {
    mongodb: mongoose.connection.readyState === 1,
  };
  const ready = Object.values(checks).every(Boolean);
  sendResponse(
    res,
    ready ? 200 : 503,
    { status: ready ? 'READY' : 'NOT_READY', checks },
    ready ? 'Dependencies ready' : 'One or more dependencies are unavailable',
  );
});

// Swagger Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// API Routes
app.use('/api/v1', routes);

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Requested route not found',
    errorCode: 'NOT_FOUND',
  });
});

// Centralized Error Handler
app.use(errorHandler);
