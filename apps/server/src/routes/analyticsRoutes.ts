import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import { ActionItem, AuditLog, Meeting, OrganizationMember } from '../models/index.js';
import { requireMembership } from '../services/orgService.js';

const router = Router();

const getSingleQueryValue = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : undefined;
  return typeof value === 'string' ? value : undefined;
};

router.use(auth);

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const organizationId = getSingleQueryValue(req.query.organizationId);

    const meetingQuery: Record<string, unknown> = {
      $or: [{ organizerId: req.user!.id }, { participantIds: req.user!.id }],
    };
    const taskQuery: Record<string, unknown> = {};

    if (organizationId) {
      await requireMembership(organizationId, req.user!.id);
      meetingQuery.organizationId = organizationId;
      taskQuery.organizationId = organizationId;
    }

    const [totalMeetings, upcomingMeetings, completedMeetings, meetings] = await Promise.all([
      Meeting.countDocuments(meetingQuery),
      Meeting.countDocuments({ ...meetingQuery, meetingStatus: 'SCHEDULED' }),
      Meeting.countDocuments({ ...meetingQuery, meetingStatus: 'COMPLETED' }),
      Meeting.find(meetingQuery).select('durationSeconds scheduledStart meetingStatus title'),
    ]);

    const totalSeconds = meetings.reduce((acc, m) => acc + (m.durationSeconds || 0), 0);
    const totalDurationHours = Number((totalSeconds / 3600).toFixed(1));
    const avgDurationMinutes = completedMeetings > 0 ? Math.round(totalSeconds / 60 / completedMeetings) : 0;

    const [totalTasks, pendingTasks, completedTasks, urgentTasks] = await Promise.all([
      ActionItem.countDocuments(taskQuery),
      ActionItem.countDocuments({ ...taskQuery, status: { $ne: 'COMPLETED' } }),
      ActionItem.countDocuments({ ...taskQuery, status: 'COMPLETED' }),
      ActionItem.countDocuments({ ...taskQuery, priority: 'URGENT', status: { $ne: 'COMPLETED' } }),
    ]);

    const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const teamMembers = organizationId
      ? await OrganizationMember.countDocuments({ organizationId })
      : 1;

    const recentMeetings = await Meeting.find(meetingQuery)
      .populate('organizerId', 'name email avatarUrl')
      .sort({ scheduledStart: -1 })
      .limit(5);

    const recentActivities = await AuditLog.find(
      organizationId ? { organizationId } : { userId: req.user!.id },
    )
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    // Meetings per day/week aggregate for charts
    const now = new Date();
    const past7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const meetingsPerWeek = past7Days.map((day) => {
      const count = meetings.filter((m) => m.scheduledStart && m.scheduledStart.toISOString().startsWith(day)).length;
      return { day, count };
    });

    sendResponse(res, 200, {
      totalMeetings,
      upcomingMeetings,
      completedMeetings,
      totalDurationHours,
      avgDurationMinutes,
      activeTasks: pendingTasks,
      pendingTasks,
      completedTasks,
      urgentTasks,
      taskCompletionRate,
      teamMembers,
      recentMeetings,
      recentActivities,
      meetingsPerWeek,
    }, 'Dashboard analytics');
  }),
);

router.get(
  '/meetings',
  asyncHandler(async (req, res) => {
    const organizationId = getSingleQueryValue(req.query.organizationId);
    const meetingQuery: Record<string, unknown> = {
      $or: [{ organizerId: req.user!.id }, { participantIds: req.user!.id }],
    };
    if (organizationId) meetingQuery.organizationId = organizationId;

    const meetings = await Meeting.find(meetingQuery).sort({ scheduledStart: -1 });
    sendResponse(res, 200, meetings, 'Meeting analytics');
  }),
);

router.get(
  '/tasks',
  asyncHandler(async (req, res) => {
    const organizationId = getSingleQueryValue(req.query.organizationId);
    const taskQuery: Record<string, unknown> = {};
    if (organizationId) taskQuery.organizationId = organizationId;

    const tasks = await ActionItem.find(taskQuery).populate('assigneeId', 'name');
    sendResponse(res, 200, tasks, 'Task analytics');
  }),
);

export default router;
