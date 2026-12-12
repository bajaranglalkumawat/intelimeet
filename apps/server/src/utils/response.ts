import type { Response } from 'express';

export function sendResponse<T>(res: Response, status: number, data: T, message?: string) {
  return res.status(status).json({ success: status >= 200 && status < 300, data, message });
}

export function ok<T>(res: Response, data: T, message?: string, status = 200) {
  return sendResponse(res, status, data, message);
}

export function fail(res: Response, message: string, errorCode: string, status = 400) {
  return res.status(status).json({ success: false, message, errorCode });
}
