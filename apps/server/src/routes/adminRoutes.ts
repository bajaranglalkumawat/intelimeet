import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth, requireRole } from '../middleware/auth.js';
import { User, Organization, Meeting, ActionItem, AuditLog } from '../models/index.js';
import { NotFoundError } from '../utils/errors.js';
import { ROLES } from '@intellmeet/shared';

const router = Router();

router.use(auth);
router.use(requireRole(ROLES.SUPER_ADMIN));

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [totalUsers, totalOrganizations, totalMeetings, totalTasks, disabledUsers] = await Promise.all([
      User.countDocuments(),
      Organization.countDocuments(),
      Meeting.countDocuments(),
      ActionItem.countDocuments(),
      User.countDocuments({ isDisabled: true }),
    ]);
    sendResponse(res, 200, {
      totalUsers,
      totalOrganizations,
      totalMeetings,
      totalTasks,
      disabledUsers,
    }, 'Admin system statistics');
  }),
);

router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    sendResponse(res, 200, users, 'Users list');
  }),
);

router.patch(
  '/users/:id/disable',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new NotFoundError('User not found');
    user.isDisabled = req.body.isDisabled ?? !user.isDisabled;
    await user.save();
    sendResponse(res, 200, user, `User ${user.isDisabled ? 'disabled' : 'enabled'}`);
  }),
);

router.patch(
  '/users/:id/role',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new NotFoundError('User not found');
    user.role = req.body.role;
    await user.save();
    sendResponse(res, 200, user, 'User global role updated');
  }),
);

router.get(
  '/organizations',
  asyncHandler(async (_req, res) => {
    const orgs = await Organization.find().populate('ownerId', 'name email').sort({ createdAt: -1 });
    sendResponse(res, 200, orgs, 'Organizations list');
  }),
);

router.get(
  '/meetings',
  asyncHandler(async (_req, res) => {
    const meetings = await Meeting.find()
      .populate('organizerId', 'name email')
      .populate('organizationId', 'name')
      .sort({ createdAt: -1 })
      .limit(100);
    sendResponse(res, 200, meetings, 'Meetings list');
  }),
);

router.get(
  '/logs',
  asyncHandler(async (_req, res) => {
    const logs = await AuditLog.find().populate('userId', 'name email').sort({ createdAt: -1 }).limit(100);
    sendResponse(res, 200, logs, 'System audit logs');
  }),
);

export default router;
