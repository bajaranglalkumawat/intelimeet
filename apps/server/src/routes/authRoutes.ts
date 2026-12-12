import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import * as authService from '../services/authService.js';
import { auth } from '../middleware/auth.js';
import { env } from '../config/env.js';

const router = Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    sendResponse(res, 201, result, 'Registration successful');
  }),
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const result = await authService.login(req.body, req.ip);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    sendResponse(res, 200, result, 'Login successful');
  }),
);

router.post(
  '/logout',
  asyncHandler(async (_req, res) => {
    res.clearCookie('refreshToken');
    sendResponse(res, 200, null, 'Logged out successfully');
  }),
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) {
      sendResponse(res, 401, null, 'Refresh token missing');
      return;
    }
    const result = authService.refresh(token);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    sendResponse(res, 200, result, 'Token refreshed');
  }),
);

router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    await authService.forgotPassword(req.body);
    sendResponse(res, 200, null, 'If the email exists, a reset link has been sent');
  }),
);

router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    await authService.resetPassword(req.body);
    sendResponse(res, 200, null, 'Password reset successful');
  }),
);

router.post(
  '/verify-email',
  asyncHandler(async (req, res) => {
    await authService.verifyEmail(req.body.token);
    sendResponse(res, 200, null, 'Email verified successfully');
  }),
);

router.post(
  '/change-password',
  auth,
  asyncHandler(async (req, res) => {
    await authService.changePassword(req.user!.id, req.body);
    sendResponse(res, 200, null, 'Password changed successfully');
  }),
);

export default router;
