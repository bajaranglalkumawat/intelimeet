import winston from 'winston';
import { env } from '../config/env.js';

const redact = winston.format((info) => {
  const banned = ['password', 'token', 'authorization', 'apiKey', 'secret'];
  const meta = info as Record<string, unknown>;
  for (const key of Object.keys(meta)) {
    if (banned.some((b) => key.toLowerCase().includes(b))) {
      meta[key] = '[REDACTED]';
    }
  }
  return info;
});

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: winston.format.combine(
    redact(),
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [new winston.transports.Console()],
});
