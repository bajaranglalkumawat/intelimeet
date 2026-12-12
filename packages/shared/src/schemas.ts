import { z } from 'zod';
import { ROLES } from './roles.js';
import { TASK_PRIORITY, TASK_STATUS } from './enums.js';

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  jobTitle: z.string().max(120).optional(),
  bio: z.string().max(1000).optional(),
  timezone: z.string().max(80).optional(),
  notificationPreferences: z
    .object({
      email: z.boolean().optional(),
      inApp: z.boolean().optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const createOrganizationSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum([ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.MEMBER]).default(ROLES.MEMBER),
});

export const createMeetingSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(4000).optional(),
  organizationId: z.string().min(1),
  scheduledStart: z.string().datetime(),
  scheduledEnd: z.string().datetime(),
  timezone: z.string().min(1),
  agenda: z.string().max(4000).optional(),
  participantIds: z.array(z.string()).default([]),
});

export const createTaskSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(4000).optional(),
  organizationId: z.string().min(1),
  meetingId: z.string().optional(),
  assigneeId: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default(TASK_PRIORITY.MEDIUM),
  dueDate: z.string().datetime().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).default(TASK_STATUS.TODO),
});

export const meetingStatusSchema = z.enum(['SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED']);

export const aiActionItemSchema = z.object({
  title: z.string(),
  description: z.string().optional().default(''),
  assignee: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default(TASK_PRIORITY.MEDIUM),
  dueDate: z.string().optional(),
});

export const aiSummarySchema = z.object({
  summary: z.string(),
  executiveSummary: z.string().optional(),
  detailedSummary: z.string().optional(),
  keyPoints: z.array(z.string()).default([]),
  decisions: z.array(z.string()).default([]),
  actionItems: z.array(aiActionItemSchema).default([]),
  questionsRaised: z.array(z.string()).default([]),
  followUpPoints: z.array(z.string()).default([]),
  participantsMentioned: z.array(z.string()).default([]),
  topicsDiscussed: z.array(z.string()).default([]),
});

export const updateOrganizationSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(500).optional(),
});

export const createTeamSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  organizationId: z.string().min(1),
  memberIds: z.array(z.string()).default([]),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum([ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.MEMBER]),
});

export const updateMeetingSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().max(4000).optional(),
  scheduledStart: z.string().datetime().optional(),
  scheduledEnd: z.string().datetime().optional(),
  timezone: z.string().min(1).optional(),
  agenda: z.string().max(4000).optional(),
  participantIds: z.array(z.string()).optional(),
  meetingStatus: meetingStatusSchema.optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().max(4000).optional(),
  assigneeId: z.string().nullable().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
});

export const createTaskCommentSchema = z.object({
  body: z.string().min(1).max(2000),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateMeetingInput = z.infer<typeof createMeetingSchema>;
export type UpdateMeetingInput = z.infer<typeof updateMeetingSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type AiSummary = z.infer<typeof aiSummarySchema>;

