import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import { User } from '../models/index.js';
import { updateProfileSchema } from '@intellmeet/shared';
import { NotFoundError } from '../utils/errors.js';

const router = Router();

router.use(auth);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw new NotFoundError('User not found');
    sendResponse(res, 200, user, 'Profile fetched successfully');
  }),
);

router.patch(
  '/me',
  asyncHandler(async (req, res) => {
    const data = updateProfileSchema.parse(req.body);
    const user = await User.findByIdAndUpdate(req.user!.id, { $set: data }, { new: true });
    if (!user) throw new NotFoundError('User not found');
    sendResponse(res, 200, user, 'Profile updated successfully');
  }),
);

export default router;
