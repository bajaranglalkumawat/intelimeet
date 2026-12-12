import crypto from 'node:crypto';
import { createMeetingSchema, updateMeetingSchema } from '@intellmeet/shared';
import {
  ActionItem,
  Decision,
  Meeting,
  MeetingMessage,
  MeetingSummary,
  Transcript,
} from '../models/index.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { requireMembership } from './orgService.js';
import { audit } from './auditService.js';
import { getAIService, AI_PROMPT_VERSION } from './ai/index.js';
import { getTranscriptionProvider } from './transcription/index.js';
import { env } from '../config/env.js';
import { ValidationAppError } from '../utils/errors.js';

export async function canAccessMeeting(meeting: { organizerId: unknown; participantIds: unknown[] }, userId: string) {
  const ids = [String(meeting.organizerId), ...meeting.participantIds.map(String)];
  return ids.includes(userId);
}

export async function createMeeting(userId: string, input: unknown) {
  const data = createMeetingSchema.parse(input);
  await requireMembership(data.organizationId, userId);
  const meeting = await Meeting.create({
    ...data,
    organizerId: userId,
    participantIds: Array.from(new Set([userId, ...data.participantIds])),
    scheduledStart: new Date(data.scheduledStart),
    scheduledEnd: new Date(data.scheduledEnd),
    meetingRoomId: crypto.randomUUID(),
    meetingStatus: 'SCHEDULED',
  });
  await audit({
    userId,
    organizationId: data.organizationId,
    action: 'MEETING_CREATED',
    resource: 'Meeting',
    resourceId: String(meeting._id),
  });
  return meeting;
}

export async function listMeetings(userId: string, organizationId?: string) {
  const q: Record<string, unknown> = {
    $or: [{ organizerId: userId }, { participantIds: userId }],
  };
  if (organizationId) q.organizationId = organizationId;
  return Meeting.find(q)
    .populate('organizerId', 'name email avatarUrl')
    .populate('participantIds', 'name email avatarUrl')
    .sort({ scheduledStart: -1 });
}

export async function getMeeting(id: string, userId: string) {
  const meeting = await Meeting.findById(id)
    .populate('organizerId', 'name email avatarUrl jobTitle')
    .populate('participantIds', 'name email avatarUrl jobTitle');
  if (!meeting) throw new NotFoundError('Meeting not found');
  if (!(await canAccessMeeting(meeting, userId))) throw new ForbiddenError('Access denied to meeting');
  return meeting;
}

export async function updateMeeting(id: string, userId: string, input: unknown) {
  const meeting = await Meeting.findById(id);
  if (!meeting) throw new NotFoundError('Meeting not found');
  if (String(meeting.organizerId) !== userId) throw new ForbiddenError('Only organizer can edit meeting');
  const data = updateMeetingSchema.parse(input);
  const updated = await Meeting.findByIdAndUpdate(
    id,
    {
      ...data,
      scheduledStart: data.scheduledStart ? new Date(data.scheduledStart) : undefined,
      scheduledEnd: data.scheduledEnd ? new Date(data.scheduledEnd) : undefined,
    },
    { new: true },
  );
  await audit({ userId, action: 'MEETING_UPDATED', resource: 'Meeting', resourceId: id });
  return updated;
}

export async function deleteMeeting(id: string, userId: string) {
  const meeting = await Meeting.findById(id);
  if (!meeting) throw new NotFoundError('Meeting not found');
  if (String(meeting.organizerId) !== userId) throw new ForbiddenError('Only organizer can delete meeting');
  await Meeting.findByIdAndDelete(id);
  await audit({ userId, action: 'MEETING_DELETED', resource: 'Meeting', resourceId: id });
}

export async function joinMeeting(id: string, userId: string) {
  const meeting = await getMeeting(id, userId);
  if (meeting.meetingStatus === 'CANCELLED') throw new ForbiddenError('Meeting cancelled');
  if (meeting.meetingStatus === 'SCHEDULED') {
    meeting.meetingStatus = 'LIVE';
    meeting.startedAt = new Date();
    await meeting.save();
    await audit({ userId, action: 'MEETING_STARTED', resource: 'Meeting', resourceId: id });
  }
  return meeting;
}

export async function endMeeting(id: string, userId: string) {
  const meeting = await getMeeting(id, userId);
  if (String(meeting.organizerId) !== userId) throw new ForbiddenError('Only organizer can end meeting');
  if (meeting.meetingStatus === 'COMPLETED') return meeting;
  meeting.meetingStatus = 'COMPLETED';
  meeting.endedAt = new Date();
  if (meeting.startedAt) {
    meeting.durationSeconds = Math.round((meeting.endedAt.getTime() - meeting.startedAt.getTime()) / 1000);
  }
  await meeting.save();
  await audit({ userId, action: 'MEETING_ENDED', resource: 'Meeting', resourceId: id });
  return meeting;
}

export async function getTranscript(meetingId: string, userId: string) {
  await getMeeting(meetingId, userId);
  return Transcript.findOne({ meetingId });
}

export async function transcribeMeeting(
  meetingId: string,
  userId: string,
  file: { buffer: Buffer; originalname: string; mimetype: string },
) {
  await getMeeting(meetingId, userId);
  const allowedAudioTypes = ['audio/mpeg', 'audio/mp4', 'audio/mp4a-latm', 'audio/wav', 'audio/webm', 'audio/ogg'];
  if (!allowedAudioTypes.includes(file.mimetype)) {
    throw new ValidationAppError('Unsupported recording format');
  }
  const fullText = await getTranscriptionProvider().transcribe(file);
  if (!fullText.trim()) throw new ValidationAppError('No speech was detected in the recording');
  return Transcript.findOneAndUpdate(
    { meetingId },
    { status: 'COMPLETED', provider: env.TRANSCRIPTION_PROVIDER, fullText },
    { upsert: true, new: true },
  );
}

export async function summarizeMeeting(id: string, userId: string) {
  const meeting = await getMeeting(id, userId);
  const transcript = await Transcript.findOne({ meetingId: meeting._id });
  if (!transcript?.fullText) throw new ValidationAppError('Upload a meeting recording before generating its summary');
  const ai = getAIService();
  const result = await ai.analyzeMeeting(transcript!.fullText);
  const configured = Boolean(env.OPENAI_API_KEY) && env.AI_PROVIDER !== 'mock';
  const summary = await MeetingSummary.findOneAndUpdate(
    { meetingId: meeting._id },
    {
      ...result,
      status: configured ? 'COMPLETED' : 'NOT_CONFIGURED',
      model: configured ? 'gpt-4o-mini' : 'mock',
      promptVersion: AI_PROMPT_VERSION,
      generatedAt: new Date(),
      source: 'AI',
    },
    { upsert: true, new: true },
  );
  await ActionItem.deleteMany({ meetingId: meeting._id, source: 'AI' });
  await ActionItem.insertMany(
    result.actionItems.map((item) => ({
      organizationId: meeting.organizationId,
      meetingId: meeting._id,
      title: item.title,
      description: item.description,
      priority: item.priority,
      dueDate: item.dueDate ? new Date(item.dueDate) : undefined,
      source: 'AI',
      createdById: userId,
    })),
  );
  await Decision.deleteMany({ meetingId: meeting._id, source: 'AI' });
  await Decision.insertMany(
    result.decisions.map((title) => ({
      meetingId: meeting._id,
      title,
      explanation: title,
      confidence: configured ? 0.75 : 0,
      timestamp: new Date(),
      source: 'AI',
    })),
  );
  return summary;
}

export async function getMeetingSummary(meetingId: string, userId: string) {
  await getMeeting(meetingId, userId);
  return MeetingSummary.findOne({ meetingId });
}

export async function getMeetingActionItems(meetingId: string, userId: string) {
  await getMeeting(meetingId, userId);
  return ActionItem.find({ meetingId }).populate('assigneeId', 'name email avatarUrl');
}

export async function getMeetingDecisions(meetingId: string, userId: string) {
  await getMeeting(meetingId, userId);
  return Decision.find({ meetingId });
}

export async function getMeetingMessages(meetingId: string, userId: string) {
  await getMeeting(meetingId, userId);
  return MeetingMessage.find({ meetingId, deletedAt: null })
    .populate('senderId', 'name email avatarUrl')
    .sort({ createdAt: 1 });
}

export async function saveMessage(meetingId: string, userId: string, body: string, system = false) {
  return MeetingMessage.create({ meetingId, senderId: userId, body, system });
}
