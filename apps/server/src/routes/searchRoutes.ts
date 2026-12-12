import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import { ActionItem, Decision, Meeting, Team, Transcript, User } from '../models/index.js';

const router = Router();

const getSingleQueryValue = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : undefined;
  return typeof value === 'string' ? value : undefined;
};

router.use(auth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = getSingleQueryValue(req.query.q) ?? '';
    if (!q || q.trim().length < 2) {
      sendResponse(res, 200, {
        meetings: [],
        tasks: [],
        users: [],
        teams: [],
        decisions: [],
        transcripts: [],
      }, 'Search results');
      return;
    }

    const regex = new RegExp(q.trim(), 'i');

    const [meetings, tasks, users, teams, decisions, transcripts] = await Promise.all([
      Meeting.find({
        $and: [
          { $or: [{ title: regex }, { description: regex }, { agenda: regex }] },
          { $or: [{ organizerId: req.user!.id }, { participantIds: req.user!.id }] },
        ],
      })
        .limit(10)
        .select('title description scheduledStart meetingStatus'),

      ActionItem.find({
        $or: [{ title: regex }, { description: regex }],
      })
        .limit(10)
        .populate('assigneeId', 'name email'),

      User.find({
        $or: [{ name: regex }, { email: regex }, { jobTitle: regex }],
      })
        .limit(10)
        .select('name email avatarUrl jobTitle'),

      Team.find({
        $or: [{ name: regex }, { description: regex }],
      }).limit(10),

      Decision.find({
        $or: [{ title: regex }, { explanation: regex }],
      }).limit(10),

      Transcript.find({
        fullText: regex,
      })
        .limit(10)
        .populate('meetingId', 'title'),
    ]);

    sendResponse(res, 200, {
      meetings,
      tasks,
      users,
      teams,
      decisions,
      transcripts,
    }, 'Search results');
  }),
);

export default router;
