import type { Server as HTTPServer } from 'node:http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyAccessToken } from '../services/tokenService.js';
import { logger } from '../utils/logger.js';
import { endMeeting, saveMessage } from '../services/meetingService.js';
import { Meeting, OrganizationMember, User } from '../models/index.js';

export interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    role: string;
    name?: string;
  };
}

let io: SocketIOServer | null = null;

function reportSocketError(socket: AuthenticatedSocket, event: string, error: unknown) {
  logger.warn({ event: 'socket_event_failed', socketEvent: event, userId: socket.user?.id, error: String(error) });
  socket.emit('socket-error', { event, message: 'Unable to process the request' });
}

async function canAccessMeeting(meetingId: string, userId: string): Promise<boolean> {
  const meeting = await Meeting.findById(meetingId).select('organizerId participantIds');
  if (!meeting) return false;
  return (
    String(meeting.organizerId) === userId ||
    meeting.participantIds.some((participantId) => String(participantId) === userId)
  );
}

function isMeetingParticipantSocket(socket: Pick<Socket, 'rooms'>, meetingId: string): boolean {
  return socket.rooms.has(`meeting:${meetingId}`);
}

async function isMeetingOrganizer(meetingId: string, userId: string): Promise<boolean> {
  return Boolean(await Meeting.exists({ _id: meetingId, organizerId: userId }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function relayMeetingSignal(
  socket: AuthenticatedSocket,
  payload: unknown,
  field: 'offer' | 'answer' | 'candidate',
  event: 'offer' | 'answer' | 'ice-candidate',
) {
  if (!isRecord(payload)) return;
  const { meetingId, targetSocketId } = payload;
  const signal = payload[field];
  if (
    typeof meetingId !== 'string' ||
    typeof targetSocketId !== 'string' ||
    !isMeetingParticipantSocket(socket, meetingId) ||
    !isRecord(signal)
  ) return;
  const target = io?.sockets.sockets.get(targetSocketId);
  if (!target || !isMeetingParticipantSocket(target, meetingId)) return;
  io?.to(targetSocketId).emit(event, {
    fromSocketId: socket.id,
    fromUserId: socket.user!.id,
    [field]: signal,
    meetingId,
  });
}

export function initializeSocketIO(httpServer: HTTPServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NODE_ENV === 'production'
        ? process.env.FRONTEND_URL
        : [process.env.FRONTEND_URL || 'http://localhost:5173', 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    },
  });

  // Authentication Middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7)
          : undefined);

      if (!token) {
        return next(new Error('Authentication required for socket connection'));
      }

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub).select('name email avatarUrl role isDisabled');
      if (!user || user.isDisabled) {
        return next(new Error('Account is unavailable'));
      }
      socket.user = {
        id: payload.sub,
        email: user.email,
        role: user.role,
        name: user.name,
      };
      next();
    } catch (err) {
      logger.warn({ event: 'socket_auth_failed', error: String(err) });
      next(new Error('Invalid socket authentication token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const user = socket.user!;
    logger.info({ event: 'socket_connected', userId: user.id, socketId: socket.id });

    // Join personal room for targeted notifications
    socket.join(`user:${user.id}`);

    // Join Organization room
    socket.on('join-organization', async (organizationId: unknown) => {
      try {
        if (typeof organizationId !== 'string' || !organizationId) {
          socket.emit('socket-error', { event: 'join-organization', message: 'Organization ID is required' });
          return;
        }
        const membership = await OrganizationMember.exists({ organizationId, userId: user.id });
        if (!membership) {
          socket.emit('socket-error', { event: 'join-organization', message: 'Organization access denied' });
          return;
        }
        await socket.join(`org:${organizationId}`);
      } catch (error) {
        reportSocketError(socket, 'join-organization', error);
      }
    });

    // Join Meeting Room
    socket.on('join-room', async (payload: { meetingId?: unknown } | undefined) => {
      try {
        const meetingId = payload?.meetingId;
        if (typeof meetingId !== 'string' || !(await canAccessMeeting(meetingId, user.id))) {
          socket.emit('socket-error', { event: 'join-room', message: 'Meeting access denied' });
          return;
        }
        const roomKey = `meeting:${meetingId}`;
        await socket.join(roomKey);
        logger.info({ event: 'user_joined_room', userId: user.id, meetingId });
        socket.to(roomKey).emit('user-joined', { userId: user.id, name: user.name, socketId: socket.id });
        socket.to(roomKey).emit('participant-joined', { userId: user.id, name: user.name, socketId: socket.id });
      } catch (error) {
        reportSocketError(socket, 'join-room', error);
      }
    });

    socket.on('leave-room', (payload: { meetingId?: unknown } | undefined) => {
      const meetingId = payload?.meetingId;
      if (typeof meetingId !== 'string' || !isMeetingParticipantSocket(socket, meetingId)) return;
      const roomKey = `meeting:${meetingId}`;
      socket.leave(roomKey);
      socket.to(roomKey).emit('user-left', { userId: user.id, socketId: socket.id });
      socket.to(roomKey).emit('participant-left', { userId: user.id, socketId: socket.id });
    });

    // WebRTC Signaling
    socket.on('offer', (payload: unknown) => relayMeetingSignal(socket, payload, 'offer', 'offer'));
    socket.on('webrtc-offer', (payload: unknown) => relayMeetingSignal(socket, payload, 'offer', 'offer'));
    socket.on('answer', (payload: unknown) => relayMeetingSignal(socket, payload, 'answer', 'answer'));
    socket.on('webrtc-answer', (payload: unknown) => relayMeetingSignal(socket, payload, 'answer', 'answer'));
    socket.on('ice-candidate', (payload: unknown) => relayMeetingSignal(socket, payload, 'candidate', 'ice-candidate'));

    // Audio/Video Controls & State Sync
    socket.on('toggle-mic', (payload: unknown) => {
      if (!isRecord(payload)) return;
      const { meetingId, enabled } = payload;
      if (typeof meetingId !== 'string') return;
      if (!isMeetingParticipantSocket(socket, meetingId) || typeof enabled !== 'boolean') return;
      io?.to(`meeting:${meetingId}`).emit('toggle-mic', { userId: user.id, enabled });
    });

    socket.on('toggle-camera', (payload: unknown) => {
      if (!isRecord(payload)) return;
      const { meetingId, enabled } = payload;
      if (typeof meetingId !== 'string') return;
      if (!isMeetingParticipantSocket(socket, meetingId) || typeof enabled !== 'boolean') return;
      io?.to(`meeting:${meetingId}`).emit('toggle-camera', { userId: user.id, enabled });
    });

    socket.on('screen-share-started', (payload: unknown) => {
      if (!isRecord(payload) || typeof payload.meetingId !== 'string') return;
      const { meetingId } = payload;
      if (!isMeetingParticipantSocket(socket, meetingId)) return;
      io?.to(`meeting:${meetingId}`).emit('screen-share-started', { userId: user.id, socketId: socket.id });
    });

    socket.on('screen-share-stopped', (payload: unknown) => {
      if (!isRecord(payload) || typeof payload.meetingId !== 'string') return;
      const { meetingId } = payload;
      if (!isMeetingParticipantSocket(socket, meetingId)) return;
      io?.to(`meeting:${meetingId}`).emit('screen-share-stopped', { userId: user.id, socketId: socket.id });
    });

    socket.on('raise-hand', (payload: unknown) => {
      if (!isRecord(payload) || typeof payload.meetingId !== 'string') return;
      const { meetingId } = payload;
      if (!isMeetingParticipantSocket(socket, meetingId)) return;
      io?.to(`meeting:${meetingId}`).emit('raise-hand', { userId: user.id, name: user.name });
    });

    socket.on('lower-hand', (payload: unknown) => {
      if (!isRecord(payload) || typeof payload.meetingId !== 'string') return;
      const { meetingId } = payload;
      if (!isMeetingParticipantSocket(socket, meetingId)) return;
      io?.to(`meeting:${meetingId}`).emit('lower-hand', { userId: user.id });
    });

    // Real-time Chat
    socket.on('meeting-message', async (payload: unknown) => {
      try {
        if (!isRecord(payload) || typeof payload.meetingId !== 'string' || typeof payload.body !== 'string') return;
        const { meetingId, body } = payload;
        if (!isMeetingParticipantSocket(socket, meetingId) || typeof body !== 'string' || !body.trim()) return;
        if (body.length > 4000) {
          socket.emit('socket-error', { event: 'meeting-message', message: 'Message exceeds maximum length' });
          return;
        }
        const msg = await saveMessage(meetingId, user.id, body.trim());
        io?.to(`meeting:${meetingId}`).emit('meeting-message', {
          id: String(msg._id),
          meetingId,
          senderId: user.id,
          senderName: user.name,
          body: body.trim(),
          createdAt: msg.createdAt,
        });
      } catch (error) {
        reportSocketError(socket, 'meeting-message', error);
      }
    });

    // Organizer Host Controls
    socket.on('remove-participant', async (payload: unknown) => {
      try {
        if (!isRecord(payload) || typeof payload.meetingId !== 'string') return;
        const { meetingId, targetUserId } = payload;
        if (!isMeetingParticipantSocket(socket, meetingId)) return;
        if (!(await isMeetingOrganizer(meetingId, user.id))) {
          socket.emit('socket-error', { event: 'remove-participant', message: 'Only the meeting organizer can remove participants' });
          return;
        }
        if (typeof targetUserId !== 'string' || !targetUserId || targetUserId === user.id) {
          socket.emit('socket-error', { event: 'remove-participant', message: 'A valid participant ID is required' });
          return;
        }
        io?.to(`meeting:${meetingId}`).emit('participant-removed', { targetUserId, removedBy: user.id });
      } catch (error) {
        reportSocketError(socket, 'remove-participant', error);
      }
    });

    socket.on('end-meeting', async (payload: unknown) => {
      try {
        if (!isRecord(payload) || typeof payload.meetingId !== 'string') return;
        const { meetingId } = payload;
        if (!isMeetingParticipantSocket(socket, meetingId)) return;
        if (!(await isMeetingOrganizer(meetingId, user.id))) {
          socket.emit('socket-error', { event: 'end-meeting', message: 'Only the meeting organizer can end the meeting' });
          return;
        }
        await endMeeting(meetingId, user.id);
        io?.to(`meeting:${meetingId}`).emit('meeting-ended', { endedBy: user.id });
      } catch (error) {
        reportSocketError(socket, 'end-meeting', error);
      }
    });

    socket.on('disconnect', () => {
      logger.info({ event: 'socket_disconnected', userId: user.id, socketId: socket.id });
    });
  });

  return io;
}

export function getIO(): SocketIOServer {
  if (!io) throw new Error('Socket.io has not been initialized');
  return io;
}
