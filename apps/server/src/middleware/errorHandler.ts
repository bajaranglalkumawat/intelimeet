import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({
      success: false,
      message: tooLarge ? 'Uploaded file exceeds the size limit' : 'Invalid file upload',
      errorCode: tooLarge ? 'FILE_TOO_LARGE' : 'INVALID_FILE_UPLOAD',
    });
  }
  if (err instanceof ZodError) {
    return res.status(422).json({
      success: false,
      message: err.errors[0]?.message ?? 'Validation failed',
      errorCode: 'VALIDATION_ERROR',
    });
  }
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errorCode: err.errorCode,
    });
  }
  logger.error({ event: 'unhandled_error', err: String(err) });
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    errorCode: 'INTERNAL_ERROR',
  });
}
