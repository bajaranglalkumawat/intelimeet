import { Router } from 'express';
import { createHmac } from 'node:crypto';
import multer from 'multer';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import * as meetingService from '../services/meetingService.js';
import { env } from '../config/env.js';

const router = Router();
const recordingUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
});

const getSingleQueryValue = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : undefined;
  return typeof value === 'string' ? value : undefined;
};

const getRouteParamValue = (value: string | string[] | undefined): string => Array.isArray(value) ? value[0] ?? '' : value ?? '';

router.use(auth);

router.get(
  '/rtc-config',
  asyncHandler(async (req, res) => {
    const iceServers: Array<Record<string, string | string[]>> = [{ urls: env.STUN_SERVER }];
    if (env.TURN_SERVER && env.TURN_SHARED_SECRET) {
      const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60;
      const username = `${expiresAt}:${req.user!.id}`;
      const credential = createHmac('sha1', env.TURN_SHARED_SECRET).update(username).digest('base64');
      iceServers.push({
        urls: env.TURN_SERVER.split(',').map((url) => url.trim()).filter(Boolean),
        username,
        credential,
      });
    }
    sendResponse(res, 200, { iceServers }, 'RTC configuration');
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const meeting = await meetingService.createMeeting(req.user!.id, req.body);
    sendResponse(res, 201, meeting, 'Meeting created');
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const organizationId = getSingleQueryValue(req.query.organizationId);
    const meetings = await meetingService.listMeetings(req.user!.id, organizationId);
    sendResponse(res, 200, meetings, 'Meetings list');
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const meeting = await meetingService.getMeeting(meetingId, req.user!.id);
    sendResponse(res, 200, meeting, 'Meeting details');
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const meeting = await meetingService.updateMeeting(meetingId, req.user!.id, req.body);
    sendResponse(res, 200, meeting, 'Meeting updated');
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    await meetingService.deleteMeeting(meetingId, req.user!.id);
    sendResponse(res, 200, null, 'Meeting deleted');
  }),
);

router.post(
  '/:id/join',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const meeting = await meetingService.joinMeeting(meetingId, req.user!.id);
    sendResponse(res, 200, meeting, 'Joined meeting');
  }),
);

router.post(
  '/:id/end',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const meeting = await meetingService.endMeeting(meetingId, req.user!.id);
    sendResponse(res, 200, meeting, 'Ended meeting');
  }),
);

router.get(
  '/:id/messages',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const messages = await meetingService.getMeetingMessages(meetingId, req.user!.id);
    sendResponse(res, 200, messages, 'Meeting messages');
  }),
);

router.get(
  '/:id/transcript',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const transcript = await meetingService.getTranscript(meetingId, req.user!.id);
    sendResponse(res, 200, transcript, 'Meeting transcript');
  }),
);

router.post(
  '/:id/transcript',
  recordingUpload.single('recording'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      sendResponse(res, 400, null, 'Meeting recording is required');
      return;
    }
    const meetingId = getRouteParamValue(req.params.id);
    const transcript = await meetingService.transcribeMeeting(meetingId, req.user!.id, {
      buffer: req.file.buffer,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
    });
    sendResponse(res, 201, transcript, 'Meeting recording transcribed');
  }),
);

router.get(
  '/:id/ai/summary',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const summary = await meetingService.getMeetingSummary(meetingId, req.user!.id);
    sendResponse(res, 200, summary, 'Meeting summary');
  }),
);

router.post(
  '/:id/ai/summarize',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const summary = await meetingService.summarizeMeeting(meetingId, req.user!.id);
    sendResponse(res, 200, summary, 'AI Summary generated');
  }),
);

router.get(
  '/:id/ai/action-items',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const items = await meetingService.getMeetingActionItems(meetingId, req.user!.id);
    sendResponse(res, 200, items, 'Action items');
  }),
);

router.post(
  '/:id/ai/action-items',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    await meetingService.summarizeMeeting(meetingId, req.user!.id);
    const items = await meetingService.getMeetingActionItems(meetingId, req.user!.id);
    sendResponse(res, 200, items, 'AI Action items generated');
  }),
);

router.get(
  '/:id/ai/decisions',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    const decisions = await meetingService.getMeetingDecisions(meetingId, req.user!.id);
    sendResponse(res, 200, decisions, 'Decisions');
  }),
);

router.post(
  '/:id/ai/decisions',
  asyncHandler(async (req, res) => {
    const meetingId = getRouteParamValue(req.params.id);
    await meetingService.summarizeMeeting(meetingId, req.user!.id);
    const decisions = await meetingService.getMeetingDecisions(meetingId, req.user!.id);
    sendResponse(res, 200, decisions, 'AI Decisions generated');
  }),
);

export default router;
