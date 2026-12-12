export class AppError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
    public errorCode = 'APP_ERROR',
  ) {
    super(message);
  }
}

export class AuthError extends AppError {
  constructor(message = 'Authentication required', errorCode = 'UNAUTHENTICATED') {
    super(message, 401, errorCode);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ValidationAppError extends AppError {
  constructor(message = 'Validation failed') {
    super(message, 422, 'VALIDATION_ERROR');
  }
}

export class AiError extends AppError {
  constructor(message = 'AI processing failed', errorCode = 'AI_ERROR') {
    super(message, 502, errorCode);
  }
}

export class FileUploadError extends AppError {
  constructor(message = 'File upload failed') {
    super(message, 400, 'FILE_UPLOAD_ERROR');
  }
}
