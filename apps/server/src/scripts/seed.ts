import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import {
  ActionItem,
  Decision,
  Meeting,
  MeetingSummary,
  Notification,
  Organization,
  OrganizationMember,
  Team,
  Transcript,
  User,
} from '../models/index.js';
import { logger } from '../utils/logger.js';

async function seed() {
  logger.info('Starting IntellMeet Database Seeding...');
  await mongoose.connect(env.MONGODB_URI);

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Organization.deleteMany({}),
    OrganizationMember.deleteMany({}),
    Team.deleteMany({}),
    Meeting.deleteMany({}),
    Transcript.deleteMany({}),
    MeetingSummary.deleteMany({}),
    ActionItem.deleteMany({}),
    Decision.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1 Super Admin
  const superAdmin = await User.create({
    name: 'Super Admin',
    email: 'superadmin@intellmeet.com',
    passwordHash,
    role: 'SUPER_ADMIN',
    emailVerified: true,
    jobTitle: 'System Architect & Administrator',
  });

  // 1 Organization
  const org = await Organization.create({
    name: 'Acme Enterprise Corp',
    description: 'Engineering & Product Teams Workspace',
    ownerId: superAdmin._id,
  });

  await OrganizationMember.create({
    organizationId: org._id,
    userId: superAdmin._id,
    role: 'SUPER_ADMIN',
  });

  // 1 Org Admin
  const adminUser = await User.create({
    name: 'Sarah Connor',
    email: 'sarah.admin@acme.com',
    passwordHash,
    role: 'ORG_ADMIN',
    emailVerified: true,
    jobTitle: 'VP of Engineering',
  });
  await OrganizationMember.create({ organizationId: org._id, userId: adminUser._id, role: 'ORG_ADMIN' });

  // 2 Managers
  const mgr1 = await User.create({
    name: 'Alex Rivera',
    email: 'alex.mgr@acme.com',
    passwordHash,
    role: 'MANAGER',
    emailVerified: true,
    jobTitle: 'Engineering Manager',
  });
  const mgr2 = await User.create({
    name: 'Elena Rostova',
    email: 'elena.mgr@acme.com',
    passwordHash,
    role: 'MANAGER',
    emailVerified: true,
    jobTitle: 'Product Lead',
  });

  await OrganizationMember.create({ organizationId: org._id, userId: mgr1._id, role: 'MANAGER' });
  await OrganizationMember.create({ organizationId: org._id, userId: mgr2._id, role: 'MANAGER' });

  // 5 Members
  const memberUsers = await Promise.all([
    User.create({ name: 'David Kim', email: 'david.kim@acme.com', passwordHash, role: 'MEMBER', emailVerified: true, jobTitle: 'Senior Frontend Engineer' }),
    User.create({ name: 'Jessica Taylor', email: 'jessica.t@acme.com', passwordHash, role: 'MEMBER', emailVerified: true, jobTitle: 'Backend Engineer' }),
    User.create({ name: 'Marcus Brody', email: 'marcus.b@acme.com', passwordHash, role: 'MEMBER', emailVerified: true, jobTitle: 'DevOps Lead' }),
    User.create({ name: 'Sophia Chen', email: 'sophia.c@acme.com', passwordHash, role: 'MEMBER', emailVerified: true, jobTitle: 'UI/UX Designer' }),
    User.create({ name: 'Liam Johnson', email: 'liam.j@acme.com', passwordHash, role: 'MEMBER', emailVerified: true, jobTitle: 'QA Engineer' }),
  ]);

  for (const u of memberUsers) {
    await OrganizationMember.create({ organizationId: org._id, userId: u._id, role: 'MEMBER' });
  }

  const allMembers = [superAdmin._id, adminUser._id, mgr1._id, mgr2._id, ...memberUsers.map((u) => u._id)];

  // Team
  await Team.create({
    organizationId: org._id,
    name: 'Core Platform Engineering',
    description: 'Frontend, Backend, and Infrastructure Team',
    memberIds: allMembers,
  });

  // 5 Meetings
  const now = new Date();
  const meetingsData = [
    {
      title: 'Sprint Planning & Architecture Sync',
      description: 'Discuss Q4 roadmap, microservices breakdown, and database optimization.',
      organizerId: mgr1._id,
      participantIds: [mgr1._id, memberUsers[0]._id, memberUsers[1]._id, memberUsers[2]._id],
      scheduledStart: new Date(now.getTime() - 2 * 3600 * 1000),
      scheduledEnd: new Date(now.getTime() - 1 * 3600 * 1000),
      meetingStatus: 'COMPLETED',
      durationSeconds: 3450,
      agenda: '1. Architecture Review\n2. Database Indexing\n3. Sprint Task Allocation',
    },
    {
      title: 'Daily Engineering Standup',
      description: 'Quick check-in on current blockers and daily deliverables.',
      organizerId: mgr1._id,
      participantIds: allMembers,
      scheduledStart: new Date(now.getTime() + 1 * 3600 * 1000),
      scheduledEnd: new Date(now.getTime() + 1.5 * 3600 * 1000),
      meetingStatus: 'SCHEDULED',
      agenda: '1. Yesterday Accomplishments\n2. Today Focus\n3. Blockers',
    },
    {
      title: 'Product UI/UX Review',
      description: 'Reviewing modern WebRTC video grid layout and dark-mode themes.',
      organizerId: mgr2._id,
      participantIds: [mgr2._id, memberUsers[0]._id, memberUsers[3]._id],
      scheduledStart: new Date(now.getTime() + 24 * 3600 * 1000),
      scheduledEnd: new Date(now.getTime() + 25 * 3600 * 1000),
      meetingStatus: 'SCHEDULED',
      agenda: '1. Figma Mockup Review\n2. Accessibility Standard Check',
    },
    {
      title: 'AI Services & OpenAI Integration Review',
      description: 'Evaluating Whisper speech-to-text accuracy and structured JSON extraction.',
      organizerId: adminUser._id,
      participantIds: [adminUser._id, mgr1._id, memberUsers[1]._id],
      scheduledStart: new Date(now.getTime() - 48 * 3600 * 1000),
      scheduledEnd: new Date(now.getTime() - 47 * 3600 * 1000),
      meetingStatus: 'COMPLETED',
      durationSeconds: 3600,
      agenda: '1. AI Provider Abstraction\n2. OpenAI API rate limits\n3. Mock AI Fallback',
    },
    {
      title: 'All-Hands Product Strategy & Quarterly Goals',
      description: 'Company-wide meeting on enterprise SaaS roadmap and growth.',
      organizerId: superAdmin._id,
      participantIds: allMembers,
      scheduledStart: new Date(now.getTime() + 72 * 3600 * 1000),
      scheduledEnd: new Date(now.getTime() + 74 * 3600 * 1000),
      meetingStatus: 'SCHEDULED',
      agenda: '1. Revenue Goals\n2. Enterprise Security & Compliance\n3. Q&A',
    },
  ];

  for (const mData of meetingsData) {
    const meeting = await Meeting.create({
      ...mData,
      organizationId: org._id,
      timezone: 'UTC',
      meetingRoomId: new mongoose.Types.ObjectId().toString(),
    });

    if (mData.meetingStatus === 'COMPLETED') {
      const fullText = `Alex Rivera (Organizer): Welcome everyone to the ${mData.title}. Today we need to lock down our platform architecture.\nDavid Kim: Frontend is set up with Vite, React, Tailwind CSS, and WebRTC.\nJessica Taylor: Backend Express API and MongoDB schemas are verified. We should add Redis caching.\nAlex Rivera: Great. Action items: David will finish the meeting room video grid UI by Friday, Jessica will implement task management API endpoints, and Marcus will set up Docker Compose.`;

      await Transcript.create({
        meetingId: meeting._id,
        status: 'COMPLETED',
        provider: 'openai',
        fullText,
      });

      await MeetingSummary.create({
        meetingId: meeting._id,
        status: 'COMPLETED',
        model: 'gpt-4o-mini',
        promptVersion: 'v1',
        generatedAt: new Date(),
        source: 'AI',
        executiveSummary: `The team reviewed ${mData.title}, approving the modular full-stack architecture, WebRTC video integration, and AI transcription pipeline.`,
        detailedSummary: `The meeting focused on establishing production-grade standards for IntellMeet. Key topics included React UI performance, real-time WebRTC media streams, Socket.io signaling, and structured AI summary generation.`,
        keyPoints: [
          'WebRTC peer connections configured with STUN/TURN servers.',
          'Socket.io handling room state and real-time signaling.',
          'OpenAI GPT-4o-mini structured summary extraction validated.',
        ],
        questionsRaised: ['How will Redis adapter handle 10,000 concurrent socket connections?'],
        followUpPoints: ['Benchmark WebRTC mesh vs SFU media server for large rooms.'],
        participantsMentioned: ['Alex Rivera', 'David Kim', 'Jessica Taylor', 'Marcus Brody'],
        topicsDiscussed: ['Architecture', 'WebRTC', 'OpenAI', 'Security'],
      });

      await Decision.create({
        meetingId: meeting._id,
        title: 'Use WebRTC mesh architecture for 1:1 and small group meetings',
        explanation: 'Peer-to-peer WebRTC provides sub-100ms latency without media proxy costs.',
        confidence: 0.95,
        source: 'AI',
        timestamp: new Date(),
      });
    }
  }

  // 10 Tasks / Action Items
  const tasksData = [
    { title: 'Implement WebRTC mesh signaling in frontend', description: 'Handle RTCPeerConnection offers, answers, and ICE candidate exchange.', assigneeId: memberUsers[0]._id, priority: 'HIGH', status: 'IN_PROGRESS' },
    { title: 'Build interactive Kanban board view for Tasks', description: 'Enable drag-and-drop or column select between TODO, IN_PROGRESS, COMPLETED.', assigneeId: memberUsers[0]._id, priority: 'MEDIUM', status: 'COMPLETED' },
    { title: 'Set up OpenAI Whisper speech-to-text integration', description: 'Extract audio stream and pass to OpenAI API or mock fallback.', assigneeId: memberUsers[1]._id, priority: 'HIGH', status: 'TODO' },
    { title: 'Create Docker Compose dev environment', description: 'Containerize frontend Vite app, server Express app, MongoDB, and Redis.', assigneeId: memberUsers[2]._id, priority: 'URGENT', status: 'IN_PROGRESS' },
    { title: 'Design high-contrast dark theme for Meeting Room', description: 'Ensure ARIA accessible contrast ratios and speaker highlighting.', assigneeId: memberUsers[3]._id, priority: 'MEDIUM', status: 'COMPLETED' },
    { title: 'Write integration test suite for Auth and Meetings API', description: 'Use Vitest and Supertest to verify RBAC access controls.', assigneeId: memberUsers[4]._id, priority: 'HIGH', status: 'TODO' },
    { title: 'Add Redis Socket.io adapter for horizontal scaling', description: 'Configure Socket.io Redis adapter for multi-instance deployments.', assigneeId: memberUsers[2]._id, priority: 'MEDIUM', status: 'TODO' },
    { title: 'Implement Cloudinary and AWS S3 storage provider', description: 'Abstract file storage provider for meeting recording and document uploads.', assigneeId: memberUsers[1]._id, priority: 'MEDIUM', status: 'COMPLETED' },
    { title: 'Verify rate limiting and Helmet security headers', description: 'Ensure API protection against brute-force and XSS attacks.', assigneeId: adminUser._id, priority: 'HIGH', status: 'COMPLETED' },
    { title: 'Create automated seed script for development', description: 'Seed database with realistic Super Admin, Org, Users, Meetings, and Tasks.', assigneeId: superAdmin._id, priority: 'LOW', status: 'COMPLETED' },
  ];

  for (const t of tasksData) {
    await ActionItem.create({
      ...t,
      organizationId: org._id,
      createdById: adminUser._id,
      dueDate: new Date(now.getTime() + 5 * 24 * 3600 * 1000),
      source: 'MANUAL',
    });
  }

  // Notifications
  await Notification.create({
    userId: memberUsers[0]._id,
    type: 'TASK_ASSIGNED',
    title: 'New Task Assigned',
    body: 'You have been assigned: Implement WebRTC mesh signaling in frontend',
    read: false,
  });

  await Notification.create({
    userId: memberUsers[0]._id,
    type: 'MEETING_INVITATION',
    title: 'Meeting Invitation',
    body: 'You are invited to Daily Engineering Standup',
    read: true,
  });

  logger.info('Database Seeding Completed Successfully!');
  logger.info(`Super Admin Login: superadmin@intellmeet.com / Password123!`);
  logger.info(`Admin Login: sarah.admin@acme.com / Password123!`);
  logger.info(`Manager Login: alex.mgr@acme.com / Password123!`);
  logger.info(`Member Login: david.kim@acme.com / Password123!`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  logger.error('Seeding failed:', err);
  process.exit(1);
});
