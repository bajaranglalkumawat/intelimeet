import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import { Notification } from '../models/index.js';
import { NotFoundError } from '../utils/errors.js';

const router = Router();

const getRouteParamValue = (value: string | string[] | undefined): string => Array.isArray(value) ? value[0] ?? '' : value ?? '';

router.use(auth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(50);
    sendResponse(res, 200, notifications, 'Notifications list');
  }),
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notificationId = getRouteParamValue(req.params.id);
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId: req.user!.id },
      { read: true },
      { new: true },
    );
    if (!notification) throw new NotFoundError('Notification not found');
    sendResponse(res, 200, notification, 'Notification marked as read');
  }),
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ userId: req.user!.id, read: false }, { read: true });
    sendResponse(res, 200, null, 'All notifications marked as read');
  }),
);

export default router;
